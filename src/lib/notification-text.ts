import type { TFunction } from "@/i18n/translate";

/** Translate a stored notification body, including "Changed: Fee, Venue" lists of field names. */
export function notificationBody(t: TFunction, body: string): string {
  const prefix = "Changed: ";
  if (body.startsWith(prefix)) {
    return t("Changed: {fields}", { fields: body.slice(prefix.length).split(", ").map((f) => t(f)).join(", ") });
  }
  return t(body);
}
