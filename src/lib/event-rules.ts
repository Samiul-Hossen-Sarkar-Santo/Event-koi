/** Rules about what organizers may do on their own. Safe for client and server. */
import { UNPUBLISH_WINDOW_MS } from "./constants";

/** True while the organizer may still unpublish the event without an admin (24 hours after first publishing). */
export function canUnpublishFreely(publishedAt: Date | string | null | undefined, now: Date = new Date()) {
  return !publishedAt || now.getTime() - new Date(publishedAt).getTime() < UNPUBLISH_WINDOW_MS;
}
