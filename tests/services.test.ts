import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { clearDb, startDb, stopDb } from "./setup-db";
import { registerUser, authenticate, requestPasswordReset } from "@/server/services/auth";
import { ensureDefaultCategories } from "@/server/services/categories";
import { browseEvents, cancelEventRemovalRequest, createEvent, getEventAnalytics, getEventBySlug, getEventForEdit, getOwnerStats, listUpcoming, recordVisit, requestEventRemoval, updateEvent } from "@/server/services/events";
import { askQuestion, toggleFavorite, listPublicQuestions, answerQuestion } from "@/server/services/engagement";
import { deleteAccount } from "@/server/services/account";
import { adminDeleteEvent, adminListAccountDeletionRequests, adminListEventRevisions, adminListEvents, adminListRemovalRequests, decideAccountDeletion, decideRemovalRequest, setUserStatus } from "@/server/services/admin";
import { hitRateLimit } from "@/server/security/rate-limit";
import { toSessionUser } from "@/server/auth/session";
import { eventSchema } from "@/server/validation";
import { User } from "@/server/models/user";
import { Event } from "@/server/models/event";
import { Notification, Question, Report } from "@/server/models/misc";
import type { SessionUser } from "@/lib/types";

beforeAll(startDb);
afterAll(stopDb);
beforeEach(async () => {
  await clearDb();
  await ensureDefaultCategories();
});

async function makeUser(role: "user" | "organizer", name: string = role, verified = true): Promise<SessionUser> {
  const u = await registerUser({ name, username: `${name.toLowerCase()}_${Math.random().toString(36).slice(2, 7)}`, email: `${name.toLowerCase()}${Math.random().toString(36).slice(2, 7)}@test.dev`, password: "abc12345", role, organization: "", digest: false });
  if (verified) await User.updateOne({ _id: u._id }, { emailVerifiedAt: new Date() });
  const fresh = await User.findById(u._id).lean();
  return toSessionUser(fresh!);
}

function eventInput(over: Record<string, string> = {}) {
  return eventSchema.parse({
    title: "Line Follower Challenge",
    summary: "Race your robot on our track and win prizes.",
    description: "A".repeat(80),
    category: "robotics",
    startAt: "2031-05-01T10:00",
    mode: "in_person",
    venue: "Hall A",
    confirmRights: "on",
    ...over,
  });
}

describe("auth", () => {
  it("registers, hashes passwords and rejects duplicates", async () => {
    await registerUser({ name: "Rina", username: "rina", email: "rina@test.dev", password: "abc12345", role: "user", organization: "", digest: false });
    const doc = await User.findOne({ email: "rina@test.dev" }).select("+passwordHash").lean();
    expect(doc?.passwordHash).toMatch(/^scrypt\$/);
    expect(doc?.terms.ageConfirmed).toBe(true);
    await expect(registerUser({ name: "R2", username: "rina", email: "other@test.dev", password: "abc12345", role: "user", organization: "", digest: false })).rejects.toMatchObject({
      fieldErrors: { username: expect.any(String) },
    });
  });

  it("uses the same error for unknown email and wrong password", async () => {
    await registerUser({ name: "Rina", username: "rina", email: "rina@test.dev", password: "abc12345", role: "user", organization: "", digest: false });
    await expect(authenticate("rina@test.dev", "wrong-pass1")).rejects.toThrow("Incorrect email or password.");
    await expect(authenticate("nobody@test.dev", "abc12345")).rejects.toThrow("Incorrect email or password.");
    await expect(authenticate("rina@test.dev", "abc12345")).resolves.toBeTruthy();
  });

  it("blocks banned users from signing in", async () => {
    const admin = await makeUser("organizer", "Boss");
    await User.updateOne({ _id: admin.id }, { role: "admin" });
    const target = await makeUser("user", "Target");
    await setUserStatus({ ...admin, role: "admin" }, target.id, "banned", "spam", 0, "127.0.0.1");
    const email = (await User.findById(target.id).lean())!.email;
    await expect(authenticate(email, "abc12345")).rejects.toThrow(/banned/);
  });

  it("does not reveal whether an email exists on password reset", async () => {
    await expect(requestPasswordReset("nobody@test.dev")).resolves.toBeUndefined();
  });
});

describe("events", () => {
  it("only lets verified organizers post", async () => {
    const participant = await makeUser("user", "Part");
    await expect(createEvent(participant, eventInput(), null)).rejects.toThrow(/organizer accounts/);
    const unverified = await makeUser("organizer", "Fresh", false);
    await expect(createEvent(unverified, eventInput(), null)).rejects.toThrow(/confirm your email/);
  });

  it("creates, lists, edits and deletes with ownership checks", async () => {
    const org = await makeUser("organizer", "Org");
    const other = await makeUser("organizer", "Other");
    const { id, slug } = await createEvent(org, eventInput(), null);

    const page = await browseEvents({ q: "follower" });
    expect(page.items.map((e) => e.id)).toContain(id);

    await expect(updateEvent(other, id, eventInput({ title: "Hijacked title" }), null)).rejects.toThrow(/your own events/);
    await updateEvent(org, id, eventInput({ title: "Line Follower Challenge 2" }), null);
    expect((await Event.findById(id).lean())?.title).toBe("Line Follower Challenge 2");

    expect(await getEventBySlug(slug, null)).not.toBeNull();
  });

  it("lets only the organizer edit, and routes deletion through an admin", async () => {
    const org = await makeUser("organizer", "Org");
    const boss = await makeUser("organizer", "Boss");
    await User.updateOne({ _id: boss.id }, { role: "admin" });
    const admin = { ...boss, role: "admin" as const };
    const { id, slug } = await createEvent(org, eventInput(), null);

    // Admins moderate; they cannot edit someone else's event.
    await expect(getEventForEdit(id, admin)).rejects.toThrow(/your own events/);
    await expect(updateEvent(admin, id, eventInput({ title: "Admin edit" }), null)).rejects.toThrow(/your own events/);
    const seenByAdmin = await getEventBySlug(slug, admin);
    expect(seenByAdmin?.isOwner).toBe(false);
    expect(seenByAdmin?.isAdmin).toBe(true);

    // Organizers ask; others cannot ask for them.
    await expect(requestEventRemoval(admin, id, "delete", "Please delete this one")).rejects.toThrow(/your own events/);
    await requestEventRemoval(org, id, "delete", "The event was cancelled by the venue.");
    await expect(requestEventRemoval(org, id, "delete", "Again please, it was cancelled")).rejects.toThrow(/already have a pending request/);
    expect((await adminListRemovalRequests()).map((e: { id: string }) => e.id)).toEqual([id]);

    // Cancel, ask again, admin declines: event stays and the organizer is told.
    await cancelEventRemovalRequest(org, id);
    expect(await adminListRemovalRequests()).toHaveLength(0);
    await requestEventRemoval(org, id, "delete", "The event was cancelled by the venue.");
    await decideRemovalRequest(admin, id, false, "Unpublish it instead.", "127.0.0.1");
    expect(await Event.findById(id).lean()).not.toBeNull();
    expect((await Event.findById(id).lean())?.removalRequest).toBeNull();

    // Ask again, admin approves: event is gone and the organizer is told.
    await requestEventRemoval(org, id, "delete", "The event was cancelled by the venue.");
    await decideRemovalRequest(admin, id, true, "", "127.0.0.1");
    expect(await getEventBySlug(slug, null)).toBeNull();
    const notes = await Notification.find({ user: org.id }).sort({ createdAt: 1 }).lean();
    expect(notes.map((n) => n.title)).toEqual(['Your request to delete "Line Follower Challenge" was declined', 'Your event "Line Follower Challenge" was deleted']);
  });

  it("lets organizers unpublish only in the first 24 hours; after that an admin decides", async () => {
    const org = await makeUser("organizer", "Org");
    const boss = await makeUser("organizer", "Boss");
    await User.updateOne({ _id: boss.id }, { role: "admin" });
    const { id } = await createEvent(org, eventInput(), null);
    // Within 24 hours: allowed, and publishing again is allowed too.
    await updateEvent(org, id, eventInput({ publish: "draft" }), null);
    expect((await Event.findById(id).lean())?.status).toBe("draft");
    await updateEvent(org, id, eventInput({ publish: "publish" }), null);
    // Pretend it went live two days ago.
    await Event.updateOne({ _id: id }, { publishedAt: new Date(Date.now() - 2 * 86400_000) });
    await expect(updateEvent(org, id, eventInput({ publish: "draft" }), null)).rejects.toThrow(/more than 24 hours/);
    // Editing details is still fine.
    await updateEvent(org, id, eventInput({ title: "Updated title", publish: "publish" }), null);
    await requestEventRemoval(org, id, "unpublish", "We postponed it to next year.");
    await decideRemovalRequest({ ...boss, role: "admin" }, id, true, "", "127.0.0.1");
    const ev = await Event.findById(id).lean();
    expect(ev?.status).toBe("draft");
    expect(ev?.removalRequest).toBeNull();
  });

  it("sends organizers' account deletions to an admin, but deletes participants right away", async () => {
    const student = await makeUser("user", "Student");
    expect((await deleteAccount(student.id, "abc12345", {})).deleted).toBe(true);
    expect(await User.findById(student.id)).toBeNull();

    const org = await makeUser("organizer", "Org");
    const boss = await makeUser("organizer", "Boss");
    await User.updateOne({ _id: boss.id }, { role: "admin" });
    const admin = { ...boss, role: "admin" as const };
    const { slug } = await createEvent(org, eventInput(), null);
    expect((await deleteAccount(org.id, "abc12345", {}, "Moving abroad")).deleted).toBe(false);
    expect(await User.findById(org.id)).not.toBeNull();
    expect(await getEventBySlug(slug, null)).not.toBeNull();
    const queue = await adminListAccountDeletionRequests();
    expect(queue.map((u) => [u.id, u.events, u.liveEvents, u.deletionReason])).toEqual([[org.id, 1, 1, "Moving abroad"]]);

    await decideAccountDeletion(admin, org.id, false, "Please hand the event over first.", "127.0.0.1");
    expect((await User.findById(org.id).lean())?.deletionRequest).toBeNull();
    await deleteAccount(org.id, "abc12345", {}, "Moving abroad");
    await decideAccountDeletion(admin, org.id, true, "", "127.0.0.1");
    expect(await User.findById(org.id)).toBeNull();
    expect(await getEventBySlug(slug, null)).toBeNull();
  });

  it("takes a banned organizer's events down and brings them back if the ban is lifted", async () => {
    const org = await makeUser("organizer", "Org");
    const boss = await makeUser("organizer", "Boss");
    await User.updateOne({ _id: boss.id }, { role: "admin" });
    const admin = { ...boss, role: "admin" as const };
    const { slug } = await createEvent(org, eventInput(), null);
    await setUserStatus(admin, org.id, "banned", "Scam", 0, "127.0.0.1");
    expect(await getEventBySlug(slug, null)).toBeNull();
    expect(await Event.findOne({ slug }).lean()).not.toBeNull();
    await setUserStatus(admin, org.id, "active", "", 0, "127.0.0.1");
    expect(await getEventBySlug(slug, null)).not.toBeNull();
  });

  it("keeps an edit history that survives deletion", async () => {
    const org = await makeUser("organizer", "Org");
    const { id } = await createEvent(org, eventInput({ fee: "Free" }), null);
    await updateEvent(org, id, eventInput({ fee: "Free" }), null); // no change: no revision
    await updateEvent(org, id, eventInput({ fee: "BDT 500 to bKash 01700000000", venue: "Hall B" }), null);
    const { revisions } = await adminListEventRevisions(id);
    expect(revisions).toHaveLength(1);
    expect(revisions[0].changes).toEqual([
      { field: "venue", before: "Hall A", after: "Hall B" },
      { field: "fee", before: "Free", after: "BDT 500 to bKash 01700000000" },
    ]);
    expect(revisions[0].editor?.id).toBe(org.id);
    await Event.deleteOne({ _id: id });
    const after = await adminListEventRevisions(id);
    expect(after.slug).toBeNull();
    expect(after.revisions).toHaveLength(1);
  });

  it("counts each person once for views and register clicks", async () => {
    const org = await makeUser("organizer", "Org");
    const { id, slug } = await createEvent(org, eventInput(), null);
    expect(await recordVisit(id, "view", "a:one")).toBe(true);
    expect(await recordVisit(id, "view", "a:one")).toBe(false);
    expect(await recordVisit(id, "view", "u:two")).toBe(true);
    expect(await recordVisit(id, "view", null)).toBe(false); // bots
    await recordVisit(id, "register", "a:one");
    await recordVisit(id, "register", "a:one");
    expect((await getEventBySlug(slug, null))?.event.stats).toEqual({ views: 2, favorites: 0 });
    expect(await getOwnerStats(id, org.id)).toEqual({ views: 2, registrationClicks: 1, favorites: 0 });
    const other = await makeUser("organizer", "Other");
    expect(await getOwnerStats(id, other.id)).toBeNull();
  });

  it("notifies every admin about organizer edits, merging quick repeat edits", async () => {
    const org = await makeUser("organizer", "Org");
    const a1 = await makeUser("organizer", "AdminOne");
    const a2 = await makeUser("organizer", "AdminTwo");
    await User.updateMany({ _id: { $in: [a1.id, a2.id] } }, { role: "admin" });
    const { id } = await createEvent(org, eventInput(), null);
    await updateEvent(org, id, eventInput({ fee: "BDT 100" }), null);
    await updateEvent(org, id, eventInput({ fee: "BDT 200", venue: "Hall C" }), null);
    for (const a of [a1, a2]) {
      const notes = await Notification.find({ user: a.id }).lean();
      expect(notes).toHaveLength(1);
      expect(notes[0].link).toBe(`/admin/events/${id}/history`);
      expect(notes[0].body).toBe("Changed: Fee, Venue");
    }
    expect(await Notification.countDocuments({ user: org.id })).toBe(0);
  });

  it("tracks sources, daily totals and trending", async () => {
    const org = await makeUser("organizer", "Org");
    const a = await createEvent(org, eventInput({ title: "Older buzz" }), null);
    const b = await createEvent(org, eventInput({ title: "Fresh buzz" }), null);
    const week = 7 * 86400_000;
    const now = Date.now();
    for (let i = 0; i < 3; i++) await recordVisit(a.id, "view", `a:old${i}`, "facebook", new Date(now - 2 * week));
    for (let i = 0; i < 2; i++) await recordVisit(b.id, "view", `a:new${i}`, i ? "whatsapp" : "direct", new Date(now));
    await recordVisit(b.id, "register", "a:new0", "direct", new Date(now));
    // Trending favours recent views over older ones.
    expect((await listUpcoming({ limit: 5, sort: "trending" })).map((e) => e.title)).toEqual(["Fresh buzz", "Older buzz"]);
    const stats = await getEventAnalytics(b.id, org.id, 30, new Date(now));
    expect(stats?.daily.at(-1)).toMatchObject({ views: 2, registerClicks: 1 });
    expect(stats?.sources.filter((s) => s.views)).toEqual([
      { source: "whatsapp", views: 1 },
      { source: "direct", views: 1 },
    ]);
    const other = await makeUser("organizer", "Other");
    expect(await getEventAnalytics(b.id, other.id)).toBeNull();
  });

  it("shows report counts on the admin event list", async () => {
    const org = await makeUser("organizer", "Org");
    const { id } = await createEvent(org, eventInput(), null);
    await Report.create({ targetType: "event", targetId: id, targetLabel: "x", reporter: null, reason: "spam", status: "open" });
    await Report.create({ targetType: "event", targetId: id, targetLabel: "x", reporter: null, reason: "spam", status: "dismissed" });
    const all = await adminListEvents({});
    expect(all.items[0]).toMatchObject({ openReports: 1, totalReports: 2 });
    expect((await adminListEvents({ reported: true })).items).toHaveLength(1);
  });

  it("lets an admin delete any event directly and notifies the organizer", async () => {
    const org = await makeUser("organizer", "Org");
    const boss = await makeUser("organizer", "Boss");
    await User.updateOne({ _id: boss.id }, { role: "admin" });
    const { id, slug } = await createEvent(org, eventInput(), null);
    await adminDeleteEvent({ ...boss, role: "admin" }, id, "Spam listing", "127.0.0.1");
    expect(await getEventBySlug(slug, null)).toBeNull();
    expect((await Notification.findOne({ user: org.id }).lean())?.body).toBe("Spam listing");
  });

  it("hides drafts from the public but not from the owner", async () => {
    const org = await makeUser("organizer", "Org");
    const { slug } = await createEvent(org, eventInput({ publish: "draft" }), null);
    expect(await getEventBySlug(slug, null)).toBeNull();
    expect(await getEventBySlug(slug, org)).not.toBeNull();
    expect((await browseEvents({})).total).toBe(0);
  });

  it("rejects unknown categories", async () => {
    const org = await makeUser("organizer", "Org");
    await expect(createEvent(org, eventInput({ category: "not-a-category" }), null)).rejects.toThrow(/category/i);
  });
});

describe("engagement and privacy", () => {
  it("toggles favorites and keeps the counter in sync", async () => {
    const org = await makeUser("organizer", "Org");
    const user = await makeUser("user", "Fan");
    const { id } = await createEvent(org, eventInput(), null);
    expect(await toggleFavorite(user.id, id)).toBe(true);
    expect((await Event.findById(id).lean())?.stats.favorites).toBe(1);
    expect(await toggleFavorite(user.id, id)).toBe(false);
    expect((await Event.findById(id).lean())?.stats.favorites).toBe(0);
  });

  it("shows only first names on public answers and anonymises deleted askers", async () => {
    const org = await makeUser("organizer", "Org");
    const user = await makeUser("user", "Rina Ahmed");
    const { id } = await createEvent(org, eventInput(), null);
    await askQuestion(user, id, "Can first-year students join?");
    const q = await Question.findOne({ event: id }).lean();
    await answerQuestion(org, String(q!._id), "Yes, everyone is welcome.", true);
    const pub = await listPublicQuestions(id);
    expect(pub[0].askerName).toBe("Rina");

    await deleteAccount(user.id, "abc12345", {});
    expect(await User.findById(user.id)).toBeNull();
    const after = await Question.findById(q!._id).lean();
    expect(after?.asker).toBeNull();
    expect(after?.askerName).toBe("Former member");
  });

  it("checks the password before deleting or requesting deletion", async () => {
    const org = await makeUser("organizer", "Org");
    await createEvent(org, eventInput(), null);
    await expect(deleteAccount(org.id, "wrong-pass", {})).rejects.toThrow(/incorrect/i);
    expect((await User.findById(org.id).lean())?.deletionRequest ?? null).toBeNull();
  });
});

describe("rate limiting", () => {
  it("allows up to the limit then blocks", async () => {
    const results = [];
    for (let i = 0; i < 4; i++) results.push((await hitRateLimit("test:key", 3, 60)).ok);
    expect(results).toEqual([true, true, true, false]);
  });
});

describe("event teams", () => {
  it("gives admins and moderators the right access, and hands events over", async () => {
    const { addTeamMember, changeTeamRole, removeTeamMember, transferOwnership, listTeam } = await import("@/server/services/event-team");
    const { listOrganizerEvents } = await import("@/server/services/events");
    const { listOrganizerQuestions, listOrganizerInquiries, createInquiry } = await import("@/server/services/engagement");
    const owner = await makeUser("organizer", "Owner");
    const helper = await makeUser("organizer", "Helper");
    const mod = await makeUser("organizer", "Mod");
    const outsider = await makeUser("organizer", "Out");
    const participant = await makeUser("user", "Part");
    const ev = await createEvent(owner, eventInput({ publish: "publish" }), null);

    // Members need an organizer account; strangers cannot manage the team.
    await expect(addTeamMember(owner, ev.id, participant.username, "moderator")).rejects.toThrow(/organizer account/);
    await expect(addTeamMember(outsider, ev.id, helper.username, "admin")).rejects.toThrow(/permission/);

    await addTeamMember(owner, ev.id, `@${helper.username}`, "admin");
    await expect(addTeamMember(owner, ev.id, helper.username, "moderator")).rejects.toThrow(/already/);
    // Event admins may add moderators but not other admins.
    await expect(addTeamMember(helper, ev.id, outsider.username, "admin")).rejects.toThrow(/only add moderators/);
    await addTeamMember(helper, ev.id, mod.username, "moderator");

    // Admin edits; moderator cannot, but sees the event and its questions, not sponsor inquiries.
    await expect(updateEvent(helper, ev.id, eventInput({ title: "Renamed by admin", publish: "publish" }), null)).resolves.toBeTruthy();
    await expect(updateEvent(mod, ev.id, eventInput({ publish: "publish" }), null)).rejects.toThrow(/own events/);
    await expect(getEventForEdit(ev.id, mod)).rejects.toThrow();
    expect((await listOrganizerEvents(mod.id)).map((e) => e.myRole)).toEqual(["moderator"]);
    await askQuestion(participant, ev.id, "Can first years join?");
    await expect(askQuestion(mod, ev.id, "Self question")).rejects.toThrow(/own event/);
    expect(await listOrganizerQuestions(mod, "pending")).toHaveLength(1);
    await createInquiry(ev.id, { company: "Acme Ltd", contactName: "A", email: "a@acme.dev", phone: "", message: "We would like to sponsor." });
    expect(await listOrganizerInquiries(helper, false)).toHaveLength(1);
    expect(await listOrganizerInquiries(mod, false)).toHaveLength(0);
    expect(await getOwnerStats(ev.id, mod.id)).toBeTruthy();
    expect(await getOwnerStats(ev.id, outsider.id)).toBeNull();

    // Only the owner can request removal or hand over; admins cannot remove other admins.
    await expect(requestEventRemoval(helper, ev.id, "delete", "Duplicate of another listing")).rejects.toThrow();
    await expect(removeTeamMember(mod, ev.id, helper.id)).rejects.toThrow(/Only the owner/);
    await changeTeamRole(owner, ev.id, mod.id, "admin");

    // Hand over: helper becomes owner, previous owner stays as an event admin, inbox follows.
    await expect(transferOwnership(helper, ev.id, helper.id)).rejects.toThrow(/permission/);
    await transferOwnership(owner, ev.id, helper.id);
    const after = await Event.findById(ev.id).lean();
    expect(String(after!.organizer)).toBe(helper.id);
    expect(after!.team.find((m) => String(m.user) === owner.id)?.role).toBe("admin");
    expect(String((await Question.findOne({ event: ev.id }).lean())!.organizer)).toBe(helper.id);
    const team = await listTeam(owner, ev.id);
    expect(team.myRole).toBe("admin");

    // Anyone can leave.
    await removeTeamMember(mod, ev.id, mod.id);
    expect((await listTeam(helper, ev.id)).members.map((m) => m.role).sort()).toEqual(["admin", "owner"]);
  });

  it("passes an event to its team when the owner deletes their account", async () => {
    const { addTeamMember } = await import("@/server/services/event-team");
    const { purgeAccount } = await import("@/server/services/account");
    const owner = await makeUser("organizer", "Leaver");
    const heir = await makeUser("organizer", "Heir");
    const kept = await createEvent(owner, eventInput({ publish: "publish" }), null);
    const solo = await createEvent(owner, eventInput({ title: "Solo event", publish: "publish" }), null);
    await addTeamMember(owner, kept.id, heir.username, "moderator");
    await purgeAccount(owner.id);
    const k = await Event.findById(kept.id).lean();
    expect(String(k!.organizer)).toBe(heir.id);
    expect(k!.team).toHaveLength(0);
    expect(await Event.findById(solo.id)).toBeNull();
  });
});

describe("site traffic", () => {
  it("counts visits and unique visitors per day", async () => {
    const { recordSiteVisit, siteKpis } = await import("@/server/services/site-stats");
    const now = new Date("2031-01-10T08:00:00Z");
    await recordSiteVisit("a:1", now);
    await recordSiteVisit("a:1", now);
    await recordSiteVisit("a:2", now);
    const k = await siteKpis(now);
    expect(k.visits.allTime).toBe(3);
    expect(k.visits.today).toBe(3);
    expect(k.visits.todayVisitors).toBe(2);
    expect(k.daily).toHaveLength(30);
  });
});
