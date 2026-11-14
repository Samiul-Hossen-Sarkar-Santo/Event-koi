"use server";

import { redirect } from "next/navigation";
import { refresh, updateTag } from "next/cache";
import { CATEGORIES_TAG } from "@/server/cache";
import { getCurrentUser } from "@/server/auth/session";
import { cancelEventRemovalRequest, createEvent, requestEventRemoval, updateEvent } from "@/server/services/events";
import { suggestCategory } from "@/server/services/categories";
import { audit } from "@/server/services/audit";
import { enforceRateLimit, RATE_LIMITS } from "@/server/security/rate-limit";
import { getClientIp } from "@/server/security/request";
import { eventSchema, removalRequestSchema, suggestCategorySchema } from "@/server/validation";
import { AppError, toActionError, type ActionResult } from "@/server/errors";
import { formFile, isObjectId, parseForm } from "./helpers";
import { fetchCoverImage, importFromText, importFromUrl } from "@/server/services/event-import";
import { isFacebookUrl, type ImportedEvent } from "@/lib/event-import";
import { env } from "@/server/env";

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

/** Organizers ask an admin to unpublish (after 24 hours) or delete their event. */
export async function requestRemovalAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  try {
    const user = await organizer();
    const id = formData.get("id");
    if (!isObjectId(id)) throw new AppError("Event not found.", "NOT_FOUND");
    const { kind, reason } = parseForm(removalRequestSchema, formData);
    const { title } = await requestEventRemoval(user, id, kind, reason);
    await audit({ actorId: user.id, action: `event.${kind}_requested`, summary: `Asked to ${kind} "${title}": ${reason}`, targetType: "Event", targetId: id, ip: await getClientIp() });
    refresh();
    return { ok: true, message: "Request sent. An admin will review it, and you will get a notification with the decision." };
  } catch (err) {
    return toActionError(err);
  }
}

export async function cancelRemovalAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  try {
    const user = await organizer();
    const id = formData.get("id");
    if (!isObjectId(id)) throw new AppError("Event not found.", "NOT_FOUND");
    const { title } = await cancelEventRemovalRequest(user, id);
    await audit({ actorId: user.id, action: "event.removal_request_cancelled", summary: `Cancelled request for "${title}"`, targetType: "Event", targetId: id, ip: await getClientIp() });
    refresh();
    return { ok: true, message: "Request cancelled." };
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
    // Facebook links go through a paid scraping service: cap them per person and per day overall.
    if (url && isFacebookUrl(url) && env().BRIGHTDATA_API_TOKEN) {
      const busy = "The Facebook importer has reached its limit for today. Paste the event text instead.";
      await enforceRateLimit(`event:import:fb:${user.id}`, ...RATE_LIMITS.facebookImportPerUser, busy);
      await enforceRateLimit("event:import:fb:all", env().BRIGHTDATA_DAILY_LIMIT, 24 * 60 * 60, busy);
    }
    const event = url ? await importFromUrl(url) : importFromText(text);
    const cover = await fetchCoverImage(event.imageUrl);
    return { ok: true, data: { event, cover, via: url ? (isFacebookUrl(url) ? "facebook" : "link") : "text" } };
  } catch (err) {
    return toActionError(err);
  }
}
