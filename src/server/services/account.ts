import "server-only";
import { Types } from "mongoose";
import { connectDB } from "../db";
import { User } from "../models/user";
import { Event } from "../models/event";
import { Appeal, AuditLog, Favorite, Notification, Question, Report, Session, SponsorInquiry, Token, Warning } from "../models/misc";
import { AppError } from "../errors";
import { verifyPassword } from "../auth/crypto";
import { deleteImage, uploadImage } from "../storage";
import { sendMail } from "../email/mailer";
import { emails } from "../email/templates";
import { purgeEvent } from "./events";
import { audit, notify } from "./audit";
import { removeFromAllTeams } from "./event-team";
import { toNotification, toProfile } from "./mappers";
import { LIMITS } from "@/lib/constants";
import type { NotificationDTO, ProfileDTO } from "@/lib/types";

const oid = (id: string) => new Types.ObjectId(id);

export async function getProfile(userId: string): Promise<ProfileDTO> {
  await connectDB();
  const user = await User.findById(userId).lean();
  if (!user) throw new AppError("Account not found.", "NOT_FOUND");
  return toProfile(user);
}

/** True if the person has organized any event (deleting their account then needs an admin). */
export async function hasOrganizedEvents(userId: string): Promise<boolean> {
  await connectDB();
  return Boolean(await Event.exists({ organizer: oid(userId) }));
}

export async function updateProfile(
  userId: string,
  data: { name: string; bio: string; university: string; organization: string; phone: string; website: string; skills: string[]; interests: string[] },
) {
  await connectDB();
  await User.updateOne({ _id: oid(userId) }, { $set: data });
}

export async function updateAvatar(userId: string, file: File) {
  await connectDB();
  const user = await User.findById(userId).select("avatar");
  if (!user) throw new AppError("Account not found.", "NOT_FOUND");
  const uploaded = await uploadImage(file, "avatars", LIMITS.avatarMaxBytes);
  const old = user.avatar?.publicId;
  user.avatar = uploaded;
  await user.save();
  if (old) await deleteImage(old);
}

export async function removeAvatar(userId: string) {
  await connectDB();
  const user = await User.findById(userId).select("avatar");
  if (!user?.avatar) return;
  const old = user.avatar.publicId;
  user.avatar = null;
  await user.save();
  await deleteImage(old);
}

export async function updateEmailPrefs(userId: string, prefs: { activity: boolean; digest: boolean }) {
  await connectDB();
  await User.updateOne({ _id: oid(userId) }, { $set: { emailPrefs: prefs } });
}

export async function upgradeToOrganizer(userId: string, organization: string) {
  await connectDB();
  const user = await User.findById(userId);
  if (!user) throw new AppError("Account not found.", "NOT_FOUND");
  if (user.role !== "user") return;
  if (!user.emailVerifiedAt) throw new AppError("Please confirm your email address first.", "FORBIDDEN");
  user.role = "organizer";
  if (organization) user.organization = organization;
  await user.save();
  await audit({ actorId: userId, action: "account.upgrade_organizer", summary: `@${user.username} became an organizer`, targetType: "User", targetId: userId });
}

/* ----------------------------- Notifications ----------------------------- */

export async function listNotifications(userId: string, limit = 50): Promise<NotificationDTO[]> {
  await connectDB();
  const docs = await Notification.find({ user: oid(userId) }).sort({ createdAt: -1 }).limit(limit).lean();
  return docs.map(toNotification);
}

export async function unreadCount(userId: string): Promise<number> {
  await connectDB();
  return Notification.countDocuments({ user: oid(userId), readAt: null });
}

export async function markNotificationsRead(userId: string, id?: string) {
  await connectDB();
  const filter: Record<string, unknown> = { user: oid(userId), readAt: null };
  if (id) {
    if (!Types.ObjectId.isValid(id)) return;
    filter._id = oid(id);
  }
  await Notification.updateMany(filter, { $set: { readAt: new Date() } });
}

/* ------------------------- Data export and deletion ------------------------- */

/** Everything we hold about the user, as a JSON-serialisable object (data portability). */
export async function exportUserData(userId: string) {
  await connectDB();
  const id = oid(userId);
  const [user, events, questions, favorites, notifications, reports, appeals, warnings, sessions] = await Promise.all([
    User.findById(id).lean(),
    Event.find({ organizer: id }).lean(),
    Question.find({ asker: id }).lean(),
    Favorite.find({ user: id }).populate("event", "title slug").lean(),
    Notification.find({ user: id }).lean(),
    Report.find({ reporter: id }).select("targetType targetLabel reason details status createdAt").lean(),
    Appeal.find({ user: id }).lean(),
    Warning.find({ user: id }).select("reason createdAt").lean(),
    Session.find({ user: id }).select("createdAt expiresAt ip userAgent").lean(),
  ]);
  if (!user) throw new AppError("Account not found.", "NOT_FOUND");
  const { passwordHash: _omit, ...profile } = user as typeof user & { passwordHash?: string };
  void _omit;
  return {
    exportedAt: new Date().toISOString(),
    profile,
    eventsOrganized: events,
    questionsAsked: questions,
    favorites: favorites.map((f) => ({ savedAt: f.createdAt, event: f.event })),
    notifications,
    reportsSubmitted: reports,
    appeals,
    warnings,
    activeSessions: sessions,
  };
}

/**
 * Delete the account, or, for organizers who have posted events, ask an admin to.
 * An organizer could otherwise post a fake event, collect fees, and erase the evidence
 * by deleting their account, so those deletions are reviewed first.
 */
export async function deleteAccount(userId: string, password: string, meta: { ip?: string }, reason = ""): Promise<{ deleted: boolean }> {
  await connectDB();
  const user = await User.findById(userId).select("+passwordHash");
  if (!user) throw new AppError("Account not found.", "NOT_FOUND");
  if (!(await verifyPassword(password, user.passwordHash))) {
    throw new AppError("Your password is incorrect.", "BAD_REQUEST", { password: "Incorrect password" });
  }
  if (user.role === "admin") throw new AppError("Admin accounts cannot be self-deleted. Ask another admin to change your role first.", "FORBIDDEN");

  if (await Event.exists({ organizer: user._id })) {
    if (!user.deletionRequest?.at) {
      user.deletionRequest = { reason, at: new Date() };
      await user.save();
      await audit({ actorId: userId, action: "account.delete_requested", summary: `@${user.username} asked to delete their account`, targetType: "User", targetId: userId, ip: meta.ip });
    }
    return { deleted: false };
  }
  await purgeAccount(userId, meta);
  return { deleted: true };
}

export async function cancelAccountDeletionRequest(userId: string) {
  await connectDB();
  await User.updateOne({ _id: oid(userId) }, { $set: { deletionRequest: null } });
}

/**
 * Permanently delete the account and everything linked to it. Organizer events are
 * removed; questions the user asked are kept for the organizer but anonymised.
 */
export async function purgeAccount(userId: string, meta: { ip?: string; by?: string } = {}) {
  await connectDB();
  const user = await User.findById(userId);
  if (!user) throw new AppError("Account not found.", "NOT_FOUND");
  const id = user._id;
  const events = await Event.find({ organizer: id }).select("_id title coverImage team").lean();
  for (const e of events) {
    // An event with a team lives on: the first event admin (or else the first moderator) becomes its owner.
    const heir = [...(e.team ?? [])].sort((a, b) => (a.role === b.role ? 0 : a.role === "admin" ? -1 : 1))[0];
    if (heir) {
      await Event.updateOne({ _id: e._id }, { $set: { organizer: heir.user }, $pull: { team: { user: heir.user } } });
      await Promise.all([
        Question.updateMany({ event: e._id }, { $set: { organizer: heir.user } }),
        SponsorInquiry.updateMany({ event: e._id }, { $set: { organizer: heir.user } }),
      ]);
      await notify(heir.user, { kind: "account", title: `You are now the owner of ${e.title}`, body: "The previous owner deleted their account, so the event was handed over to you.", link: "/organizer/events" });
    } else {
      await purgeEvent(e._id, e.coverImage?.publicId);
    }
  }
  await removeFromAllTeams(String(id));

  const favs = await Favorite.find({ user: id }).select("event").lean();
  if (favs.length) {
    await Event.updateMany({ _id: { $in: favs.map((f) => f.event) }, "stats.favorites": { $gt: 0 } }, { $inc: { "stats.favorites": -1 } });
  }

  await Promise.all([
    Favorite.deleteMany({ user: id }),
    Question.updateMany({ asker: id }, { $set: { asker: null, askerName: "Former member" } }),
    SponsorInquiry.deleteMany({ organizer: id }),
    Notification.deleteMany({ user: id }),
    Session.deleteMany({ user: id }),
    Token.deleteMany({ user: id }),
    Appeal.deleteMany({ user: id }),
    Warning.deleteMany({ user: id }),
    Report.updateMany({ reporter: id }, { $set: { reporter: null } }),
    AuditLog.updateMany({ actor: id }, { $set: { actor: null } }),
  ]);
  if (user.avatar?.publicId) await deleteImage(user.avatar.publicId);
  const { email, name, username, locale } = user;
  await User.deleteOne({ _id: id });
  await audit({
    actorId: meta.by ?? null,
    action: "account.deleted",
    summary: meta.by ? `Account @${username} deleted after an admin approved the request` : `Account @${username} deleted by its owner`,
    ip: meta.ip,
  });
  await sendMail(emails.accountDeleted(email, name, locale));
}
