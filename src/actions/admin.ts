"use server";

import { refresh, updateTag } from "next/cache";
import { CATEGORIES_TAG } from "@/server/cache";
import { z } from "zod";
import { getCurrentUser } from "@/server/auth/session";
import {
  adminDeleteEvent,
  adminDeleteQuestion,
  broadcast,
  decideAppeal,
  decideAccountDeletion,
  decideRemovalRequest,
  resolveReport,
  setEventSuspended,
  setUserRestrictions,
  setUserRole,
  setUserStatus,
  warnUser,
} from "@/server/services/admin";
import { moderateCategory, saveCategory } from "@/server/services/categories";
import { audit } from "@/server/services/audit";
import { getClientIp } from "@/server/security/request";
import {
  appealDecisionSchema,
  broadcastSchema,
  categorySchema,
  deletionDecisionSchema,
  moderationSchema,
  resolveReportSchema,
  restrictionsSchema,
  userStatusSchema,
  warnSchema,
} from "@/server/validation";
import { AppError, toActionError, type ActionResult } from "@/server/errors";
import { isObjectId, parseForm } from "./helpers";
import { getRequestLang } from "@/i18n/server";
import { translate } from "@/i18n/translate";

async function admin() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") throw new AppError("Admin access required.", "FORBIDDEN");
  return { user, ip: await getClientIp() };
}

function idFrom(formData: FormData, key = "id") {
  const id = formData.get(key);
  if (!isObjectId(id)) throw new AppError("Item not found.", "NOT_FOUND");
  return id;
}

async function run(fn: () => Promise<string | void>): Promise<ActionResult> {
  try {
    const message = await fn();
    refresh();
    return { ok: true, message: message || "Done." };
  } catch (err) {
    return toActionError(err);
  }
}

export async function suspendEventAction(_p: ActionResult, fd: FormData) {
  return run(async () => {
    const { user, ip } = await admin();
    const { reason } = parseForm(moderationSchema, fd);
    await setEventSuspended(user, idFrom(fd), fd.get("suspend") === "1", reason, ip);
    return fd.get("suspend") === "1" ? "Event suspended." : "Event restored.";
  });
}

export async function adminDeleteEventAction(_p: ActionResult, fd: FormData) {
  return run(async () => {
    const { user, ip } = await admin();
    if (fd.get("confirm") !== "yes") throw new AppError("Please confirm deletion.");
    const { reason } = parseForm(moderationSchema, fd);
    await adminDeleteEvent(user, idFrom(fd), reason, ip);
    return "Event deleted.";
  });
}

export async function userStatusAction(_p: ActionResult, fd: FormData) {
  return run(async () => {
    const { user, ip } = await admin();
    const data = parseForm(userStatusSchema, fd);
    await setUserStatus(user, idFrom(fd), data.status, data.reason, data.days, ip);
    return "Account status updated.";
  });
}

export async function userRoleAction(_p: ActionResult, fd: FormData) {
  return run(async () => {
    const { user, ip } = await admin();
    const { role } = parseForm(z.object({ role: z.enum(["user", "organizer", "admin"]) }), fd);
    await setUserRole(user, idFrom(fd), role, ip);
    return "Role updated. The user will need to sign in again.";
  });
}

export async function userRestrictionsAction(_p: ActionResult, fd: FormData) {
  return run(async () => {
    const { user, ip } = await admin();
    const r = parseForm(restrictionsSchema, fd);
    await setUserRestrictions(user, idFrom(fd), r, ip);
    return "Restrictions saved.";
  });
}

export async function warnUserAction(_p: ActionResult, fd: FormData) {
  return run(async () => {
    const { user, ip } = await admin();
    const { reason } = parseForm(warnSchema, fd);
    await warnUser(user, idFrom(fd), reason, ip);
    return "Warning sent.";
  });
}

export async function resolveReportAction(_p: ActionResult, fd: FormData) {
  return run(async () => {
    const { user, ip } = await admin();
    const data = parseForm(resolveReportSchema, fd);
    await resolveReport(user, idFrom(fd), data.status, data.note, ip);
    return data.status === "resolved" ? "Report resolved." : "Report dismissed.";
  });
}

export async function deleteQuestionAction(_p: ActionResult, fd: FormData) {
  return run(async () => {
    const { user, ip } = await admin();
    await adminDeleteQuestion(user, idFrom(fd), ip);
    return "Question deleted.";
  });
}

export async function removalDecisionAction(_p: ActionResult, fd: FormData) {
  return run(async () => {
    const { user, ip } = await admin();
    const data = parseForm(deletionDecisionSchema, fd);
    await decideRemovalRequest(user, idFrom(fd), data.decision === "approved", data.response, ip);
    return data.decision === "approved" ? "Done. The organizer was notified." : "Request declined and the organizer was notified.";
  });
}

export async function accountDeletionDecisionAction(_p: ActionResult, fd: FormData) {
  return run(async () => {
    const { user, ip } = await admin();
    const data = parseForm(deletionDecisionSchema, fd);
    await decideAccountDeletion(user, idFrom(fd), data.decision === "approved", data.response, ip);
    return data.decision === "approved" ? "Account and its events deleted." : "Request declined and the person was notified.";
  });
}

export async function appealDecisionAction(_p: ActionResult, fd: FormData) {
  return run(async () => {
    const { user, ip } = await admin();
    const data = parseForm(appealDecisionSchema, fd);
    await decideAppeal(user, idFrom(fd), data.decision === "approved", data.response, ip);
    return data.decision === "approved" ? "Appeal approved and account restored." : "Appeal rejected.";
  });
}

export async function saveCategoryAction(_p: ActionResult, fd: FormData) {
  return run(async () => {
    const { user, ip } = await admin();
    const data = parseForm(categorySchema, fd);
    const id = fd.get("id");
    const saved = await saveCategory(isObjectId(id) ? id : null, data);
    updateTag(CATEGORIES_TAG);
    await audit({ actorId: user.id, action: "category.save", summary: `Saved category "${saved.name}"`, targetType: "Category", targetId: String(saved._id), ip });
    return "Category saved.";
  });
}

export async function moderateCategoryAction(_p: ActionResult, fd: FormData) {
  return run(async () => {
    const { user, ip } = await admin();
    const approve = fd.get("approve") === "1";
    const cat = await moderateCategory(idFrom(fd), approve);
    updateTag(CATEGORIES_TAG);
    await audit({ actorId: user.id, action: approve ? "category.approve" : "category.reject", summary: `${approve ? "Approved" : "Rejected"} category "${cat.name}"`, targetType: "Category", targetId: String(cat._id), ip });
    return approve ? "Category approved." : "Category rejected.";
  });
}

export async function broadcastAction(_p: ActionResult, fd: FormData) {
  return run(async () => {
    const { user, ip } = await admin();
    const data = parseForm(broadcastSchema, fd);
    const r = await broadcast(user, data, ip);
    const lang = await getRequestLang();
    const parts = [translate(lang, "Sent to {count} people.", { count: r.sent })];
    if (data.sendEmail) parts.push(translate(lang, "Emailed {count}.", { count: r.emailed }));
    if (r.skippedEmails) parts.push(translate(lang, "{count} emails were skipped to stay under the daily email limit.", { count: r.skippedEmails }));
    return parts.join(" ");
  });
}
