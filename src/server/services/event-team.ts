import "server-only";
import { Types } from "mongoose";
import { connectDB } from "../db";
import { Event } from "../models/event";
import { Question, SponsorInquiry } from "../models/misc";
import { User } from "../models/user";
import { AppError } from "../errors";
import { notify } from "./audit";
import { LIMITS, type EventTeamRole } from "@/lib/constants";
import { can, canManageMember, teamRolesWith, type EventPermission, type EventRole } from "@/lib/event-team";
import type { SessionUser } from "@/lib/types";

type TeamEntry = { user: Types.ObjectId | { _id: Types.ObjectId }; role: EventTeamRole };
type WithTeam = { organizer: Types.ObjectId | { _id: Types.ObjectId } | null; team?: TeamEntry[] | null };

const idOf = (v: Types.ObjectId | { _id: Types.ObjectId } | null | undefined) => (v ? String("_id" in v ? v._id : v) : "");

/** The viewer's role on an event document (owner, admin, moderator) or null. */
export function roleOf(event: WithTeam, userId: string | null | undefined): EventRole | null {
  if (!userId) return null;
  if (idOf(event.organizer) === userId) return "owner";
  const entry = (event.team ?? []).find((m) => idOf(m.user) === userId);
  return entry?.role ?? null;
}

/** Filter for events where `userId` holds `permission` (as owner, or as a team member with a role that has it). */
export function accessFilter(userId: string, permission: EventPermission) {
  const uid = new Types.ObjectId(userId);
  const roles = teamRolesWith(permission);
  return roles.length ? { $or: [{ organizer: uid }, { team: { $elemMatch: { user: uid, role: { $in: roles } } } }] } : { organizer: uid };
}

/** Ids of every event where the user holds a permission. */
export async function eventIdsFor(userId: string, permission: EventPermission): Promise<Types.ObjectId[]> {
  await connectDB();
  const rows = await Event.find(accessFilter(userId, permission)).select("_id").lean();
  return rows.map((r) => r._id);
}

/** Load an event's owner and team, and check the user's permission on it. */
export async function requireEventPermission(user: SessionUser, eventId: string, permission: EventPermission) {
  if (!Types.ObjectId.isValid(eventId)) throw new AppError("Event not found.", "NOT_FOUND");
  await connectDB();
  const event = await Event.findById(eventId).select("title slug organizer team status");
  if (!event) throw new AppError("Event not found.", "NOT_FOUND");
  const role = roleOf(event, user.id);
  if (!can(role, permission)) throw new AppError("You do not have permission to do that on this event.", "FORBIDDEN");
  return { event, role: role! };
}

/** Everyone who should hear about something on an event: the owner plus team members with the permission. */
export async function recipientsFor(event: WithTeam, permission: EventPermission): Promise<string[]> {
  const roles = teamRolesWith(permission);
  const ids = [idOf(event.organizer), ...(event.team ?? []).filter((m) => roles.includes(m.role)).map((m) => idOf(m.user))];
  return [...new Set(ids.filter(Boolean))];
}

export type TeamMemberDTO = { id: string; name: string; username: string; avatarUrl: string | null; role: EventRole; addedAt: Date | null; canPost: boolean };

/** The owner and the team, for the team panel on the edit page. Any team member can see it. */
export async function listTeam(user: SessionUser, eventId: string): Promise<{ myRole: EventRole; members: TeamMemberDTO[]; event: { title: string; slug: string } }> {
  if (!Types.ObjectId.isValid(eventId)) throw new AppError("Event not found.", "NOT_FOUND");
  await connectDB();
  const event = await Event.findById(eventId).select("title slug organizer team").lean();
  if (!event) throw new AppError("Event not found.", "NOT_FOUND");
  const myRole = roleOf(event, user.id);
  if (!myRole) throw new AppError("Event not found.", "NOT_FOUND");
  const ids = [event.organizer, ...(event.team ?? []).map((m) => m.user)];
  const users = await User.find({ _id: { $in: ids } }).select("name username avatar role").lean();
  const byId = new Map(users.map((u) => [String(u._id), u]));
  const toDTO = (id: Types.ObjectId, role: EventRole, addedAt: Date | null): TeamMemberDTO | null => {
    const u = byId.get(String(id));
    if (!u) return null;
    return { id: String(u._id), name: u.name, username: u.username, avatarUrl: u.avatar?.url ?? null, role, addedAt, canPost: u.role === "organizer" || u.role === "admin" };
  };
  const members = [toDTO(event.organizer, "owner", null), ...(event.team ?? []).map((m) => toDTO(m.user, m.role, m.addedAt ?? null))].filter((m): m is TeamMemberDTO => Boolean(m));
  return { myRole, members, event: { title: event.title, slug: event.slug } };
}

async function findMember(identifier: string) {
  const raw = identifier.trim();
  if (!raw) throw new AppError("Enter a username or email.");
  const isEmail = raw.includes("@") && !raw.startsWith("@");
  const query = isEmail ? { email: raw.toLowerCase() } : { username: raw.replace(/^@/, "").toLowerCase() };
  const person = await User.findOne(query).select("name username role status emailVerifiedAt").lean();
  if (!person) throw new AppError("No account found with that username or email.");
  if (person.status !== "active") throw new AppError("That account is not active.");
  if (!person.emailVerifiedAt) throw new AppError("They need to confirm their email address first.");
  if (person.role !== "organizer" && person.role !== "admin") throw new AppError("They need an organizer account first. They can switch for free in Settings.");
  return person;
}

export async function addTeamMember(actor: SessionUser, eventId: string, identifier: string, role: EventTeamRole) {
  const { event, role: myRole } = await requireEventPermission(actor, eventId, "team");
  if (!canManageMember(myRole, role)) throw new AppError("Event admins can only add moderators.", "FORBIDDEN");
  const person = await findMember(identifier);
  const pid = String(person._id);
  if (pid === String(event.organizer)) throw new AppError("That is the owner of this event.");
  if (event.team.some((m) => String(m.user) === pid)) throw new AppError("They are already on this event's team.");
  if (event.team.length >= LIMITS.teamMax) throw new AppError("A team can have up to 10 people.");
  event.team.push({ user: person._id, role, addedBy: new Types.ObjectId(actor.id), addedAt: new Date() });
  await event.save();
  await notify(person._id, {
    kind: "account",
    title: `You were added to the team of ${event.title}`,
    body: role === "admin" ? "You are an event admin: you can edit the event, answer questions and handle sponsor inquiries." : "You are an event moderator: you can answer questions and see stats.",
    link: "/organizer/events",
  });
  return { title: event.title, name: person.name, username: person.username };
}

export async function changeTeamRole(actor: SessionUser, eventId: string, userId: string, role: EventTeamRole) {
  const { event, role: myRole } = await requireEventPermission(actor, eventId, "team");
  const entry = event.team.find((m) => String(m.user) === userId);
  if (!entry) throw new AppError("That person is not on this event's team.", "NOT_FOUND");
  if (!canManageMember(myRole, entry.role) || !canManageMember(myRole, role)) throw new AppError("Only the owner can change this person's role.", "FORBIDDEN");
  if (entry.role === role) return { title: event.title };
  entry.role = role;
  await event.save();
  await notify(userId, { kind: "account", title: `Your role on ${event.title} changed`, body: role === "admin" ? "You are now an event admin." : "You are now an event moderator.", link: "/organizer/events" });
  return { title: event.title };
}

/** Remove someone from the team. Anyone on the team can remove themselves (leave). */
export async function removeTeamMember(actor: SessionUser, eventId: string, userId: string) {
  if (!Types.ObjectId.isValid(eventId) || !Types.ObjectId.isValid(userId)) throw new AppError("Event not found.", "NOT_FOUND");
  await connectDB();
  const event = await Event.findById(eventId).select("title organizer team");
  if (!event) throw new AppError("Event not found.", "NOT_FOUND");
  const entry = event.team.find((m) => String(m.user) === userId);
  if (!entry) throw new AppError("That person is not on this event's team.", "NOT_FOUND");
  const myRole = roleOf(event, actor.id);
  const leaving = userId === actor.id;
  if (!leaving && !canManageMember(myRole, entry.role)) throw new AppError("Only the owner can remove this person.", "FORBIDDEN");
  event.team = event.team.filter((m) => String(m.user) !== userId);
  await event.save();
  if (!leaving) await notify(userId, { kind: "account", title: `You were removed from the team of ${event.title}`, body: "You no longer have access to this event in your organizer studio.", link: "/organizer/events" });
  return { title: event.title, leaving };
}

/**
 * Hand the event over to someone on its team. They become the owner (shown publicly and
 * able to request deletion); the previous owner stays on as an event admin.
 */
export async function transferOwnership(actor: SessionUser, eventId: string, userId: string) {
  const { event } = await requireEventPermission(actor, eventId, "transfer");
  const entry = event.team.find((m) => String(m.user) === userId);
  if (!entry) throw new AppError("You can only hand the event over to someone on its team.");
  const next = await User.findById(userId).select("name username role status").lean();
  if (!next || next.status !== "active" || (next.role !== "organizer" && next.role !== "admin")) {
    throw new AppError("The new owner needs an active organizer account.");
  }
  const previous = event.organizer;
  event.organizer = next._id;
  event.team = [...event.team.filter((m) => String(m.user) !== userId), { user: previous, role: "admin", addedBy: next._id, addedAt: new Date() }];
  await event.save();
  // Inbox items follow the owner.
  await Promise.all([
    Question.updateMany({ event: event._id }, { $set: { organizer: next._id } }),
    SponsorInquiry.updateMany({ event: event._id }, { $set: { organizer: next._id } }),
  ]);
  await notify(next._id, { kind: "account", title: `You are now the owner of ${event.title}`, body: "The previous owner handed the event over to you and stays on the team as an event admin.", link: "/organizer/events" });
  return { title: event.title, newOwner: next.username };
}

/** Called when an account is deleted: take them off every team. */
export async function removeFromAllTeams(userId: string) {
  await connectDB();
  const uid = new Types.ObjectId(userId);
  await Event.updateMany({ "team.user": uid }, { $pull: { team: { user: uid } } });
}
