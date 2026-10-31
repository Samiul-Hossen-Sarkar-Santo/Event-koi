"use server";

import { redirect } from "next/navigation";
import { refresh, updateTag } from "next/cache";
import { CATEGORIES_TAG } from "@/server/cache";
import { getCurrentUser } from "@/server/auth/session";
import { cancelEventDeletionRequest, createEvent, requestEventDeletion, updateEvent } from "@/server/services/events";
import { suggestCategory } from "@/server/services/categories";
import { audit } from "@/server/services/audit";
import { enforceRateLimit, RATE_LIMITS } from "@/server/security/rate-limit";
import { getClientIp } from "@/server/security/request";
import { deletionRequestSchema, eventSchema, suggestCategorySchema } from "@/server/validation";
import { AppError, toActionError, type ActionResult } from "@/server/errors";
import { formFile, isObjectId, parseForm } from "./helpers";
import { fetchCoverImage, importFromText, importFromUrl } from "@/server/services/event-import";
import { isFacebookUrl, type ImportedEvent } from "@/lib/event-import";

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
    updateTag(CATEGORIES_TAG); // category counts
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

/** Organizers ask an admin to delete their event; they cannot delete it themselves. */
export async function requestDeletionAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  try {
    const user = await organizer();
    const id = formData.get("id");
    if (!isObjectId(id)) throw new AppError("Event not found.", "NOT_FOUND");
    const { reason } = parseForm(deletionRequestSchema, formData);
    const { title } = await requestEventDeletion(user, id, reason);
    await audit({ actorId: user.id, action: "event.delete_requested", summary: `Asked to delete "${title}": ${reason}`, targetType: "Event", targetId: id, ip: await getClientIp() });
    refresh();
    return { ok: true, message: "Request sent. An admin will review it, and you will get a notification with the decision." };
  } catch (err) {
    return toActionError(err);
  }
}

export async function cancelDeletionAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  try {
    const user = await organizer();
    const id = formData.get("id");
    if (!isObjectId(id)) throw new AppError("Event not found.", "NOT_FOUND");
    const { title } = await cancelEventDeletionRequest(user, id);
    await audit({ actorId: user.id, action: "event.delete_request_cancelled", summary: `Cancelled deletion request for "${title}"`, targetType: "Event", targetId: id, ip: await getClientIp() });
    refresh();
    return { ok: true, message: "Deletion request cancelled." };
  } catch (err) {
    return toActionError(err);
  }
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

export type ImportResult = ActionResult<{ event: ImportedEvent; cover: { name: string; type: string; base64: string } | null; via: "facebook" | "link" | "text" }>;

/** Read event details from a link or pasted text, for the organizer to review. Nothing is saved. */
export async function importEventAction(_prev: ImportResult, formData: FormData): Promise<ImportResult> {
  try {
    const user = await organizer();
    await enforceRateLimit(`event:import:${user.id}`, ...RATE_LIMITS.importPerUser, "You have imported a lot of events this hour. Please try again later.");
    const url = String(formData.get("url") ?? "").trim();
    const text = String(formData.get("text") ?? "").trim();
    if (!url && !text) throw new AppError("Paste a link or the event text first.");
    if (url.length > 2000 || text.length > 20000) throw new AppError("That is too long to import.");
    const event = url ? await importFromUrl(url) : importFromText(text);
    const cover = await fetchCoverImage(event.imageUrl);
    return { ok: true, data: { event, cover, via: url ? (isFacebookUrl(url) ? "facebook" : "link") : "text" } };
  } catch (err) {
    return toActionError(err);
  }
}
