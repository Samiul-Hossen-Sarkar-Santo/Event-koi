import "server-only";
import { Types, type QueryFilter } from "mongoose";
import { connectDB } from "../db";
import { Event, type IEvent } from "../models/event";
import { User, type IUser } from "../models/user";
import { Appeal, AuditLog, Category, EventRevision, Notification, Question, Report, Session, Warning, type IReport } from "../models/misc";
import { AppError } from "../errors";
import { sendMail } from "../email/mailer";
import { emails } from "../email/templates";
import { audit, notify } from "./audit";
import { purgeEvent } from "./events";
import { purgeAccount } from "./account";
import { ORGANIZER_FIELDS, paginate, toEventCard, type EventWithOrganizer } from "./mappers";
import { LIMITS, type AccountStatus, type Role } from "@/lib/constants";
import { escapeRegex } from "@/lib/utils";
import type { AdminUserDTO, AppealDTO, AuditDTO, EventCardDTO, EventRevisionDTO, Paginated, ReportDTO, SessionUser } from "@/lib/types";

const oid = (id: string) => new Types.ObjectId(id);
const PAGE = LIMITS.adminPageSize;
function assertId(id: string, what: string) {
  if (!Types.ObjectId.isValid(id)) throw new AppError(`${what} not found.`, "NOT_FOUND");
}

/* -------------------------------- Overview -------------------------------- */

export async function adminOverview() {
  await connectDB();
  const now = new Date();
  const weekAgo = new Date(now.getTime() - 7 * 86400_000);
  const [users, organizers, newUsers, events, upcoming, suspended, openReports, pendingAppeals, pendingCategories, pendingRequests, recentLogs] = await Promise.all([
    User.countDocuments({}),
    User.countDocuments({ role: "organizer" }),
    User.countDocuments({ createdAt: { $gte: weekAgo } }),
    Event.countDocuments({}),
    Event.countDocuments({ status: "published", startAt: { $gte: now } }),
    Event.countDocuments({ status: "suspended" }),
    Report.countDocuments({ status: "open" }),
    Appeal.countDocuments({ status: "pending" }),
    Category.countDocuments({ status: "pending" }),
    Event.countDocuments({ "removalRequest.at": { $type: "date" } }).then(async (n) => n + (await User.countDocuments({ "deletionRequest.at": { $type: "date" } }))),
    listAudit(1, 8).then((r) => r.items),
  ]);
  return { users, organizers, newUsers, events, upcoming, suspended, openReports, pendingAppeals, pendingCategories, pendingRequests, recentLogs };
}

/* --------------------------------- Events --------------------------------- */

export async function adminListEvents(opts: { q?: string; status?: string; page?: number; reported?: boolean }): Promise<Paginated<EventCardDTO & { openReports: number; totalReports: number }>> {
  await connectDB();
  const page = opts.page ?? 1;
  // Only well-formed events (older app versions stored events without a slug or start time).
  const filter: QueryFilter<IEvent> = { slug: { $type: "string" }, startAt: { $type: "date" } };
  if (opts.status && ["draft", "published", "suspended"].includes(opts.status)) filter.status = opts.status as never;
  if (opts.q) filter.title = { $regex: escapeRegex(opts.q), $options: "i" };
  if (opts.reported) {
    const ids = await Report.distinct("targetId", { targetType: "event", status: "open" });
    filter._id = { $in: ids };
  }
  const [docs, total] = await Promise.all([
    Event.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * PAGE)
      .limit(PAGE)
      .select("-description -rules -prizes -schedule -faqs -sponsors -speakers")
      .populate("organizer", ORGANIZER_FIELDS)
      .lean<EventWithOrganizer[]>(),
    Event.countDocuments(filter),
  ]);
  const counts = await Report.aggregate<{ _id: Types.ObjectId; open: number; total: number }>([
    { $match: { targetType: "event", targetId: { $in: docs.map((d) => d._id) } } },
    { $group: { _id: "$targetId", total: { $sum: 1 }, open: { $sum: { $cond: [{ $eq: ["$status", "open"] }, 1, 0] } } } },
  ]);
  const byId = new Map(counts.map((c) => [String(c._id), c]));
  const items = docs.map((d) => ({ ...toEventCard(d), openReports: byId.get(String(d._id))?.open ?? 0, totalReports: byId.get(String(d._id))?.total ?? 0 }));
  return paginate(items, total, page, PAGE);
}

export async function setEventSuspended(admin: SessionUser, eventId: string, suspend: boolean, reason: string, ip: string) {
  assertId(eventId, "Event");
  await connectDB();
  const event = await Event.findById(eventId);
  if (!event) throw new AppError("Event not found.", "NOT_FOUND");
  if (suspend) {
    event.status = "suspended";
    event.moderation = { reason, at: new Date(), by: oid(admin.id) };
  } else {
    event.status = "published";
    event.moderation = null;
  }
  await event.save();
  await notify(event.organizer, {
    kind: "moderation",
    title: suspend ? `Your event "${event.title}" was suspended` : `Your event "${event.title}" is live again`,
    body: suspend ? reason || "It was found to break our Community Guidelines." : "A moderator restored your event.",
    link: `/organizer/events/${event._id}/edit`,
  });
  await audit({ actorId: admin.id, action: suspend ? "event.suspend" : "event.unsuspend", summary: `${suspend ? "Suspended" : "Restored"} "${event.title}"${reason ? `: ${reason}` : ""}`, targetType: "Event", targetId: eventId, ip });
}

export async function adminDeleteEvent(admin: SessionUser, eventId: string, reason: string, ip: string) {
  assertId(eventId, "Event");
  await connectDB();
  const event = await Event.findById(eventId).select("title organizer coverImage").lean();
  if (!event) throw new AppError("Event not found.", "NOT_FOUND");
  await purgeEvent(event._id, event.coverImage?.publicId);
  await notify(event.organizer, { kind: "moderation", title: `Your event "${event.title}" was removed`, body: reason || "It was removed by a moderator for breaking our Community Guidelines." });
  await audit({ actorId: admin.id, action: "event.delete", summary: `Deleted "${event.title}"${reason ? `: ${reason}` : ""}`, targetType: "Event", targetId: eventId, ip });
}

/* ------------------------------- Edit history ------------------------------- */

/** Every saved edit of an event, newest first. Works even after the event was deleted. */
export async function adminListEventRevisions(eventId: string): Promise<{ title: string; slug: string | null; revisions: EventRevisionDTO[] }> {
  assertId(eventId, "Event");
  await connectDB();
  const [event, docs] = await Promise.all([
    Event.findById(eventId).select("title slug").lean(),
    EventRevision.find({ event: oid(eventId) }).sort({ createdAt: -1 }).limit(200).populate("editor", "name username").lean(),
  ]);
  if (!event && !docs.length) throw new AppError("Event not found.", "NOT_FOUND");
  return {
    title: event?.title ?? docs[0].eventTitle,
    slug: event?.slug ?? null,
    revisions: docs.map((r) => {
      const editor = r.editor as unknown as { _id: Types.ObjectId; name: string; username: string } | null;
      return {
        id: String(r._id),
        at: r.createdAt,
        editor: editor ? { id: String(editor._id), name: editor.name, username: editor.username } : null,
        changes: r.changes.map((c) => ({ field: c.field, before: c.before ?? "", after: c.after ?? "" })),
      };
    }),
  };
}

/** Latest edits across all events, newest first, for the admin "Edits" feed. */
export async function adminListRecentRevisions(page = 1): Promise<Paginated<EventRevisionDTO & { event: { id: string; title: string; slug: string | null } }>> {
  await connectDB();
  const [docs, total] = await Promise.all([
    EventRevision.find({}).sort({ createdAt: -1 }).skip((page - 1) * PAGE).limit(PAGE).populate("editor", "name username").lean(),
    EventRevision.estimatedDocumentCount(),
  ]);
  const live = await Event.find({ _id: { $in: docs.map((d) => d.event) } }).select("slug title").lean();
  const byId = new Map(live.map((e) => [String(e._id), e]));
  const items = docs.map((r) => {
    const editor = r.editor as unknown as { _id: Types.ObjectId; name: string; username: string } | null;
    const ev = byId.get(String(r.event));
    return {
      id: String(r._id),
      at: r.createdAt,
      editor: editor ? { id: String(editor._id), name: editor.name, username: editor.username } : null,
      changes: r.changes.map((c) => ({ field: c.field, before: c.before ?? "", after: c.after ?? "" })),
      event: { id: String(r.event), title: ev?.title ?? r.eventTitle, slug: ev?.slug ?? null },
    };
  });
  return paginate(items, total, page, PAGE);
}

/* ----------------------------- Removal requests ----------------------------- */

/** Events whose organizers asked for them to be unpublished or deleted, oldest first. */
export async function adminListRemovalRequests(): Promise<EventCardDTO[]> {
  await connectDB();
  const docs = await Event.find({ "removalRequest.at": { $type: "date" } })
    .sort({ "removalRequest.at": 1 })
    .limit(100)
    .select("-description -rules -prizes -schedule -faqs -sponsors -speakers")
    .populate("organizer", ORGANIZER_FIELDS)
    .lean<EventWithOrganizer[]>();
  return docs.map(toEventCard);
}

export async function decideRemovalRequest(admin: SessionUser, eventId: string, approve: boolean, response: string, ip: string) {
  assertId(eventId, "Event");
  await connectDB();
  const event = await Event.findById(eventId).select("title slug organizer coverImage status removalRequest").lean();
  if (!event || !event.removalRequest?.at) throw new AppError("This request was not found or was already handled.", "NOT_FOUND");
  const kind = event.removalRequest.kind ?? "delete";
  if (approve && kind === "delete") {
    await purgeEvent(event._id, event.coverImage?.publicId);
    await notify(event.organizer, { kind: "moderation", title: `Your event "${event.title}" was deleted`, body: response || "An admin approved your request to delete it." });
  } else if (approve) {
    await Event.updateOne({ _id: event._id }, { $set: { removalRequest: null, ...(event.status === "published" ? { status: "draft" } : {}) } });
    await notify(event.organizer, {
      kind: "moderation",
      title: `Your event "${event.title}" was unpublished`,
      body: response || "An admin approved your request. The event is now a draft that only you can see.",
      link: `/organizer/events/${event._id}/edit`,
    });
  } else {
    await Event.updateOne({ _id: event._id }, { $set: { removalRequest: null } });
    await notify(event.organizer, {
      kind: "moderation",
      title: kind === "delete" ? `Your request to delete "${event.title}" was declined` : `Your request to unpublish "${event.title}" was declined`,
      body: response || "An admin reviewed your request and kept the event live. You can still edit its details.",
      link: `/organizer/events/${event._id}/edit`,
    });
  }
  await audit({
    actorId: admin.id,
    action: `event.${kind}_request_${approve ? "approved" : "declined"}`,
    summary: `${approve ? "Approved" : "Declined"} ${kind === "delete" ? "deletion" : "unpublishing"} of "${event.title}"${response ? `: ${response}` : ""}`,
    targetType: "Event",
    targetId: eventId,
    ip,
  });
}

/** Organizers with events who asked to delete their account, oldest first. */
export async function adminListAccountDeletionRequests() {
  await connectDB();
  const users = await User.find({ "deletionRequest.at": { $type: "date" } }).sort({ "deletionRequest.at": 1 }).limit(100).lean();
  const counts = await Event.aggregate<{ _id: Types.ObjectId; total: number; live: number }>([
    { $match: { organizer: { $in: users.map((u) => u._id) } } },
    { $group: { _id: "$organizer", total: { $sum: 1 }, live: { $sum: { $cond: [{ $eq: ["$status", "published"] }, 1, 0] } } } },
  ]);
  const byUser = new Map(counts.map((c) => [String(c._id), c]));
  return users.map((u) => ({
    ...toAdminUser(u),
    deletionReason: u.deletionRequest?.reason ?? "",
    deletionRequestedAt: u.deletionRequest!.at,
    events: byUser.get(String(u._id))?.total ?? 0,
    liveEvents: byUser.get(String(u._id))?.live ?? 0,
  }));
}

export async function decideAccountDeletion(admin: SessionUser, userId: string, approve: boolean, response: string, ip: string) {
  assertId(userId, "User");
  await connectDB();
  const user = await User.findById(userId).select("username deletionRequest").lean();
  if (!user || !user.deletionRequest?.at) throw new AppError("This request was not found or was already handled.", "NOT_FOUND");
  if (approve) {
    await purgeAccount(userId, { ip, by: admin.id });
    return;
  }
  await User.updateOne({ _id: user._id }, { $set: { deletionRequest: null } });
  await notify(user._id, {
    kind: "moderation",
    title: "Your request to delete your account was declined",
    body: response || "An admin reviewed your request. Contact us if you have questions.",
    link: "/dashboard/settings",
  });
  await audit({ actorId: admin.id, action: "account.delete_request_declined", summary: `Declined account deletion for @${user.username}${response ? `: ${response}` : ""}`, targetType: "User", targetId: userId, ip });
}

/* --------------------------------- Users --------------------------------- */

function toAdminUser(u: IUser): AdminUserDTO {
  return {
    id: String(u._id),
    name: u.name,
    username: u.username,
    email: u.email,
    role: u.role,
    status: u.status,
    statusReason: u.statusReason ?? "",
    statusUntil: u.statusUntil ?? null,
    emailVerified: Boolean(u.emailVerifiedAt),
    warningsCount: u.warningsCount ?? 0,
    restrictions: {
      canPost: u.restrictions?.canPost ?? true,
      canAsk: u.restrictions?.canAsk ?? true,
      canReport: u.restrictions?.canReport ?? true,
    },
    createdAt: u.createdAt,
    lastLoginAt: u.lastLoginAt ?? null,
  };
}

export async function adminListUsers(opts: { q?: string; role?: string; status?: string; page?: number }): Promise<Paginated<AdminUserDTO>> {
  await connectDB();
  const page = opts.page ?? 1;
  const filter: QueryFilter<IUser> = {};
  if (opts.role && ["user", "organizer", "admin"].includes(opts.role)) filter.role = opts.role as Role;
  if (opts.status && ["active", "suspended", "banned"].includes(opts.status)) filter.status = opts.status as never;
  if (opts.q) {
    const rx = { $regex: escapeRegex(opts.q), $options: "i" };
    filter.$or = [{ name: rx }, { username: rx }, { email: rx }];
  }
  const [docs, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip((page - 1) * PAGE).limit(PAGE).lean(),
    User.countDocuments(filter),
  ]);
  return paginate(docs.map(toAdminUser), total, page, PAGE);
}

export async function adminGetUser(userId: string) {
  assertId(userId, "User");
  await connectDB();
  const u = await User.findById(userId).lean();
  if (!u) throw new AppError("User not found.", "NOT_FOUND");
  const [warnings, eventCount, reportsAgainst] = await Promise.all([
    Warning.find({ user: u._id }).sort({ createdAt: -1 }).limit(20).populate("issuedBy", "name username").lean(),
    Event.countDocuments({ organizer: u._id }),
    Report.countDocuments({ targetType: "user", targetId: u._id }),
  ]);
  return {
    user: toAdminUser(u),
    eventCount,
    reportsAgainst,
    warnings: warnings.map((w) => {
      const by = w.issuedBy as unknown as { name: string; username: string } | null;
      return { id: String(w._id), reason: w.reason, createdAt: w.createdAt, by: by ? `${by.name} (@${by.username})` : "Unknown" };
    }),
  };
}

async function guardTarget(admin: SessionUser, userId: string) {
  assertId(userId, "User");
  if (userId === admin.id) throw new AppError("You cannot change your own account here.", "FORBIDDEN");
  await connectDB();
  const user = await User.findById(userId);
  if (!user) throw new AppError("User not found.", "NOT_FOUND");
  return user;
}

export async function setUserStatus(admin: SessionUser, userId: string, status: AccountStatus, reason: string, days: number, ip: string) {
  const user = await guardTarget(admin, userId);
  if (user.role === "admin" && status !== "active") throw new AppError("Demote an admin before suspending or banning them.", "FORBIDDEN");
  user.status = status;
  user.statusReason = status === "active" ? undefined : reason;
  user.statusUntil = status === "suspended" && days > 0 ? new Date(Date.now() + days * 86400_000) : null;
  await user.save();
  if (status !== "active") await Session.deleteMany({ user: user._id });
  // A banned organizer's live events come down at once but are kept as evidence; lifting the ban restores them.
  if (status === "banned") {
    await Event.updateMany(
      { organizer: user._id, status: "published" },
      { $set: { status: "suspended", moderation: { reason: "The organizer's account was banned.", at: new Date(), by: oid(admin.id), fromBan: true } } },
    );
  } else if (status === "active") {
    await Event.updateMany({ organizer: user._id, status: "suspended", "moderation.fromBan": true }, { $set: { status: "published", moderation: null } });
  }
  await sendMail(emails.accountStatus(user.email, user.name, status, reason, user.statusUntil ?? null, user.locale));
  await audit({ actorId: admin.id, action: `user.${status}`, summary: `Set @${user.username} to ${status}${reason ? `: ${reason}` : ""}`, targetType: "User", targetId: userId, ip });
}

export async function setUserRole(admin: SessionUser, userId: string, role: Role, ip: string) {
  const user = await guardTarget(admin, userId);
  if (user.role === role) return;
  if (user.role === "admin") {
    const admins = await User.countDocuments({ role: "admin", status: "active" });
    if (admins <= 1) throw new AppError("There must be at least one admin.", "FORBIDDEN");
  }
  const previous = user.role;
  user.role = role;
  await user.save();
  // Force re-login so new permissions and session lifetime apply cleanly.
  await Session.deleteMany({ user: user._id });
  await audit({ actorId: admin.id, action: "user.role", summary: `Changed @${user.username} from ${previous} to ${role}`, targetType: "User", targetId: userId, ip });
}

export async function setUserRestrictions(admin: SessionUser, userId: string, r: { canPost: boolean; canAsk: boolean; canReport: boolean }, ip: string) {
  const user = await guardTarget(admin, userId);
  user.restrictions = r;
  await user.save();
  const off = Object.entries(r).filter(([, v]) => !v).map(([k]) => k);
  await audit({ actorId: admin.id, action: "user.restrictions", summary: `Restrictions for @${user.username}: ${off.length ? off.join(", ") + " disabled" : "none"}`, targetType: "User", targetId: userId, ip });
}

export async function warnUser(admin: SessionUser, userId: string, reason: string, ip: string) {
  const user = await guardTarget(admin, userId);
  await Warning.create({ user: user._id, issuedBy: oid(admin.id), reason });
  user.warningsCount = (user.warningsCount ?? 0) + 1;
  await user.save();
  await notify(user._id, { kind: "moderation", title: "You received a warning", body: reason, link: "/guidelines" });
  await sendMail(emails.warning(user.email, user.name, reason, user.locale));
  await audit({ actorId: admin.id, action: "user.warn", summary: `Warned @${user.username}: ${reason}`, targetType: "User", targetId: userId, ip });
}

/* -------------------------------- Reports -------------------------------- */

export async function adminListReports(status: "open" | "resolved" | "dismissed", page = 1, targetId?: string): Promise<Paginated<ReportDTO>> {
  await connectDB();
  const filter: QueryFilter<IReport> = { status };
  if (targetId && Types.ObjectId.isValid(targetId)) filter.targetId = oid(targetId);
  const [docs, total] = await Promise.all([
    Report.find(filter).sort({ createdAt: status === "open" ? 1 : -1 }).skip((page - 1) * PAGE).limit(PAGE).populate("reporter", "name username").lean(),
    Report.countDocuments(filter),
  ]);
  const eventIds = docs.filter((d) => d.targetType === "event").map((d) => d.targetId);
  const events = await Event.find({ _id: { $in: eventIds } }).select("slug").lean();
  const slugs = new Map(events.map((e) => [String(e._id), e.slug]));
  const items: ReportDTO[] = docs.map((d) => {
    const rep = d.reporter as unknown as { _id: Types.ObjectId; name: string; username: string } | null;
    let link: string | null = null;
    if (d.targetType === "event" && slugs.has(String(d.targetId))) link = `/events/${slugs.get(String(d.targetId))}`;
    if (d.targetType === "user") link = `/admin/users/${d.targetId}`;
    return {
      id: String(d._id),
      targetType: d.targetType,
      targetId: String(d.targetId),
      targetLabel: d.targetLabel,
      targetLink: link,
      reason: d.reason,
      details: d.details ?? "",
      status: d.status,
      resolutionNote: d.resolutionNote ?? "",
      reporter: rep ? { id: String(rep._id), name: rep.name, username: rep.username } : null,
      createdAt: d.createdAt,
      handledAt: d.handledAt ?? null,
    };
  });
  return paginate(items, total, page, PAGE);
}

export async function resolveReport(admin: SessionUser, reportId: string, status: "resolved" | "dismissed", note: string, ip: string) {
  assertId(reportId, "Report");
  await connectDB();
  const report = await Report.findById(reportId);
  if (!report) throw new AppError("Report not found.", "NOT_FOUND");
  report.status = status;
  report.resolutionNote = note;
  report.handledBy = oid(admin.id);
  report.handledAt = new Date();
  await report.save();
  // Close duplicates about the same target in one go.
  await Report.updateMany(
    { targetId: report.targetId, status: "open" },
    { $set: { status, resolutionNote: note || "Closed with a related report", handledBy: oid(admin.id), handledAt: new Date() } },
  );
  await audit({ actorId: admin.id, action: `report.${status}`, summary: `${status === "resolved" ? "Resolved" : "Dismissed"} report on ${report.targetType} "${report.targetLabel}"`, targetType: "Report", targetId: reportId, ip });
}

export async function adminDeleteQuestion(admin: SessionUser, questionId: string, ip: string) {
  assertId(questionId, "Question");
  await connectDB();
  const q = await Question.findByIdAndDelete(questionId).lean();
  if (q) await audit({ actorId: admin.id, action: "question.delete", summary: `Deleted question: ${q.question.slice(0, 80)}`, targetType: "Question", targetId: questionId, ip });
}

/* -------------------------------- Appeals -------------------------------- */

export async function adminListAppeals(status: "pending" | "approved" | "rejected"): Promise<AppealDTO[]> {
  await connectDB();
  const docs = await Appeal.find({ status }).sort({ createdAt: status === "pending" ? 1 : -1 }).limit(100).populate("user", "name username email status statusReason").lean();
  return docs.map((a) => {
    const u = a.user as unknown as { _id: Types.ObjectId; name: string; username: string; email: string; status: AccountStatus; statusReason?: string } | null;
    return {
      id: String(a._id),
      user: u
        ? { id: String(u._id), name: u.name, username: u.username, email: u.email, status: u.status, statusReason: u.statusReason ?? "" }
        : { id: "", name: "Deleted user", username: "", email: a.email, status: "active", statusReason: "" },
      message: a.message,
      status: a.status,
      response: a.response ?? "",
      createdAt: a.createdAt,
    };
  });
}

export async function decideAppeal(admin: SessionUser, appealId: string, approve: boolean, response: string, ip: string) {
  assertId(appealId, "Appeal");
  await connectDB();
  const appeal = await Appeal.findById(appealId);
  if (!appeal || appeal.status !== "pending") throw new AppError("Appeal not found or already decided.", "NOT_FOUND");
  appeal.status = approve ? "approved" : "rejected";
  appeal.response = response;
  appeal.handledBy = oid(admin.id);
  appeal.handledAt = new Date();
  await appeal.save();
  const user = await User.findById(appeal.user);
  if (user) {
    if (approve) {
      user.status = "active";
      user.statusReason = undefined;
      user.statusUntil = null;
      await user.save();
    }
    await sendMail(emails.appealDecision(user.email, user.name, approve, response, user.locale));
  }
  await audit({ actorId: admin.id, action: approve ? "appeal.approve" : "appeal.reject", summary: `${approve ? "Approved" : "Rejected"} appeal from ${appeal.email}`, targetType: "Appeal", targetId: appealId, ip });
}

/* ------------------------------ Broadcasting ------------------------------ */

export async function broadcast(
  admin: SessionUser,
  data: { audience: "all" | "users" | "organizers"; title: string; body: string; link: string; sendEmail: boolean },
  ip: string,
) {
  await connectDB();
  const filter: QueryFilter<IUser> = { status: "active" };
  if (data.audience === "users") filter.role = "user";
  if (data.audience === "organizers") filter.role = "organizer";
  let sent = 0;
  let emailed = 0;
  const cursor = User.find(filter).select("_id email emailPrefs locale").lean().cursor({ batchSize: 500 });
  let batch: { user: Types.ObjectId; kind: "announcement"; title: string; body: string; link?: string }[] = [];
  const emailQueue: { to: string; lang: "en" | "bn" }[] = [];
  for await (const u of cursor) {
    batch.push({ user: u._id, kind: "announcement", title: data.title, body: data.body, link: data.link || undefined });
    if (data.sendEmail && u.emailPrefs?.digest) emailQueue.push({ to: u.email, lang: u.locale ?? "en" });
    if (batch.length >= 500) {
      await Notification.insertMany(batch, { ordered: false });
      sent += batch.length;
      batch = [];
    }
  }
  if (batch.length) {
    await Notification.insertMany(batch, { ordered: false });
    sent += batch.length;
  }
  // Emails go only to people who opted in to updates. Free SMTP plans have daily caps, so we cap per broadcast.
  for (const r of emailQueue.slice(0, 250)) {
    if (await sendMail(emails.announcement(r.to, data.title, data.body, data.link || null, r.lang))) emailed++;
  }
  await audit({ actorId: admin.id, action: "broadcast", summary: `Announcement "${data.title}" to ${data.audience} (${sent} notified, ${emailed} emailed)`, ip });
  return { sent, emailed, skippedEmails: Math.max(0, emailQueue.length - 250) };
}

/* -------------------------------- Audit log -------------------------------- */

export async function listAudit(page = 1, pageSize: number = PAGE): Promise<Paginated<AuditDTO>> {
  await connectDB();
  const [docs, total] = await Promise.all([
    AuditLog.find({}).sort({ createdAt: -1 }).skip((page - 1) * pageSize).limit(pageSize).populate("actor", "name username").lean(),
    AuditLog.countDocuments({}),
  ]);
  return paginate(
    docs.map((d) => {
      const a = d.actor as unknown as { _id: Types.ObjectId; name: string; username: string } | null;
      return {
        id: String(d._id),
        action: d.action,
        summary: d.summary,
        actor: a ? { id: String(a._id), name: a.name, username: a.username } : null,
        targetType: d.targetType ?? "",
        targetId: d.targetId ? String(d.targetId) : null,
        ip: d.ip ?? "",
        createdAt: d.createdAt,
      };
    }),
    total,
    page,
    pageSize,
  );
}
