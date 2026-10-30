"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { getCurrentUser } from "@/server/auth/session";
import { createEvent, deleteEvent, updateEvent } from "@/server/services/events";
import { suggestCategory } from "@/server/services/categories";
import { audit } from "@/server/services/audit";
import { enforceRateLimit, RATE_LIMITS } from "@/server/security/rate-limit";
import { getClientIp } from "@/server/security/request";
import { eventSchema, suggestCategorySchema } from "@/server/validation";
import { AppError, toActionError, type ActionResult } from "@/server/errors";
import { formFile, isObjectId, parseForm } from "./helpers";

async function organizer() {
  const user = await getCurrentUser();
  if (!user) throw new AppError("Your session has expired. Please sign in again.", "UNAUTHORIZED");
  if (user.role !== "organizer" && user.role !== "admin") throw new AppError("Only organizer accounts can manage events.", "FORBIDDEN");
  return user;
}

export async function createEventAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  let target: string;
  try {
    const user = await organizer();
    await enforceRateLimit(`event:create:${user.id}`, ...RATE_LIMITS.eventCreatePerUser, "You have created a lot of events today. Please try again tomorrow.");
    const input = parseForm(eventSchema, formData);
    const cover = formFile(formData, "cover");
    if (cover) await enforceRateLimit(`upload:user:${user.id}`, ...RATE_LIMITS.uploadPerUser);
    const result = await createEvent(user, input, cover);
    await audit({ actorId: user.id, action: "event.create", summary: `Created "${input.title}" (${result.status})`, targetType: "Event", targetId: result.id, ip: await getClientIp() });
    target = result.status === "published" ? `/events/${result.slug}?created=1` : `/organizer/events?saved=draft`;
  } catch (err) {
    return toActionError(err);
  }
  redirect(target);
}

export async function updateEventAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  let target: string;
  try {
    const user = await organizer();
    const id = formData.get("id");
    if (!isObjectId(id)) throw new AppError("Event not found.", "NOT_FOUND");
    const input = parseForm(eventSchema, formData);
    const cover = formFile(formData, "cover");
    if (cover) await enforceRateLimit(`upload:user:${user.id}`, ...RATE_LIMITS.uploadPerUser);
    const result = await updateEvent(user, id, input, cover);
    target = result.status === "published" ? `/events/${result.slug}?updated=1` : `/organizer/events?saved=1`;
  } catch (err) {
    return toActionError(err);
  }
  redirect(target);
}

export async function deleteEventAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  try {
    const user = await organizer();
    const id = formData.get("id");
    if (!isObjectId(id)) throw new AppError("Event not found.", "NOT_FOUND");
    if (formData.get("confirm") !== "yes") return { ok: false, error: "Please confirm deletion." };
    const { title } = await deleteEvent(user, id);
    await audit({ actorId: user.id, action: "event.delete_own", summary: `Deleted own event "${title}"`, targetType: "Event", targetId: id, ip: await getClientIp() });
  } catch (err) {
    return toActionError(err);
  }
  redirect("/organizer/events?deleted=1");
}

export async function suggestCategoryAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  try {
    const user = await organizer();
    const data = parseForm(suggestCategorySchema, formData);
    await suggestCategory(user.id, data.name, data.description);
    refresh();
    return { ok: true, message: "Thanks! An admin will review your suggestion. Meanwhile, choose the closest category or “Other”." };
  } catch (err) {
    return toActionError(err);
  }
}
