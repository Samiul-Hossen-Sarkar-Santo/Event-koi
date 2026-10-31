"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { cookies } from "next/headers";
import { destroyAllSessions, getCurrentUser, SESSION_COOKIE } from "@/server/auth/session";
import { changePassword } from "@/server/services/auth";
import {
  cancelAccountDeletionRequest,
  deleteAccount,
  markNotificationsRead,
  removeAvatar,
  updateAvatar,
  updateEmailPrefs,
  updateProfile,
  upgradeToOrganizer,
} from "@/server/services/account";
import { enforceRateLimit, RATE_LIMITS } from "@/server/security/rate-limit";
import { getRequestMeta } from "@/server/security/request";
import { changePasswordSchema, deleteAccountSchema, emailPrefsSchema, profileSchema } from "@/server/validation";
import { AppError, toActionError, type ActionResult } from "@/server/errors";
import { formFile, isObjectId, parseForm } from "./helpers";
import { z } from "zod";

async function me() {
  const user = await getCurrentUser();
  if (!user) throw new AppError("Your session has expired. Please sign in again.", "UNAUTHORIZED");
  return user;
}

export async function updateProfileAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  try {
    const user = await me();
    const data = parseForm(profileSchema, formData);
    await updateProfile(user.id, data);
    refresh();
    return { ok: true, message: "Profile saved." };
  } catch (err) {
    return toActionError(err);
  }
}

export async function avatarAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  try {
    const user = await me();
    await enforceRateLimit(`upload:user:${user.id}`, ...RATE_LIMITS.uploadPerUser);
    const file = formFile(formData, "avatar");
    if (!file) return { ok: false, error: "Choose an image first." };
    await updateAvatar(user.id, file);
    refresh();
    return { ok: true, message: "Photo updated." };
  } catch (err) {
    return toActionError(err);
  }
}

export async function removeAvatarAction(): Promise<ActionResult> {
  try {
    const user = await me();
    await removeAvatar(user.id);
    refresh();
    return { ok: true, message: "Photo removed." };
  } catch (err) {
    return toActionError(err);
  }
}

export async function changePasswordAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  try {
    const user = await me();
    await enforceRateLimit(`pwchange:user:${user.id}`, 10, 3600);
    const data = parseForm(changePasswordSchema, formData);
    await changePassword(user.id, data.current, data.password);
    await destroyAllSessions(user.id, { exceptCurrent: true });
    return { ok: true, message: "Password changed. Other devices were signed out." };
  } catch (err) {
    return toActionError(err);
  }
}

export async function emailPrefsAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  try {
    const user = await me();
    const prefs = parseForm(emailPrefsSchema, formData);
    await updateEmailPrefs(user.id, prefs);
    return { ok: true, message: "Email preferences saved." };
  } catch (err) {
    return toActionError(err);
  }
}

export async function upgradeOrganizerAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  try {
    const user = await me();
    const { organization } = parseForm(z.object({ organization: z.string().trim().max(120).optional().default("") }), formData);
    await upgradeToOrganizer(user.id, organization);
  } catch (err) {
    return toActionError(err);
  }
  redirect("/organizer?welcome=1");
}

export async function deleteAccountAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  try {
    const user = await me();
    await enforceRateLimit(`delete:user:${user.id}`, 5, 3600);
    const data = parseForm(deleteAccountSchema, formData);
    const meta = await getRequestMeta();
    const { deleted } = await deleteAccount(user.id, data.password, meta, data.reason);
    if (!deleted) {
      refresh();
      return { ok: true, message: "Request sent. Because you have posted events, an admin will review it first. Your account stays active until then." };
    }
    (await cookies()).delete(SESSION_COOKIE);
  } catch (err) {
    return toActionError(err);
  }
  redirect("/?deleted=1");
}

export async function cancelAccountDeletionAction(_prev: ActionResult, _fd: FormData): Promise<ActionResult> {
  void _prev;
  void _fd;
  try {
    const user = await me();
    await cancelAccountDeletionRequest(user.id);
    refresh();
    return { ok: true, message: "Account deletion request cancelled." };
  } catch (err) {
    return toActionError(err);
  }
}

export async function markNotificationReadAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) return;
  const id = formData.get("id");
  await markNotificationsRead(user.id, isObjectId(id) ? id : undefined);
  refresh();
}

export async function markAllNotificationsReadAction() {
  const user = await getCurrentUser();
  if (!user) return;
  await markNotificationsRead(user.id);
  refresh();
}
