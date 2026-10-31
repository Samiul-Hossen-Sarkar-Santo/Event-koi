/** Classifies where a visitor came from. Pure, so it is easy to test. */
import type { TrafficSource } from "./constants";

const BY_UTM: Record<string, TrafficSource> = {
  facebook: "facebook",
  fb: "facebook",
  messenger: "facebook",
  instagram: "other",
  whatsapp: "whatsapp",
  wa: "whatsapp",
  google: "google",
  linkedin: "linkedin",
};

/**
 * `utm_source` wins (our share buttons add it, and apps such as WhatsApp send no referrer).
 * Otherwise the referring site decides. Only the category is stored, never the address.
 */
export function classifySource(referer: string | null | undefined, utmSource: string | null | undefined, ownHost: string | null | undefined): TrafficSource {
  const utm = (utmSource ?? "").trim().toLowerCase();
  if (utm) return BY_UTM[utm] ?? "other";
  if (!referer) return "direct";
  let host: string;
  try {
    host = new URL(referer).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "direct";
  }
  if (ownHost && host === ownHost.toLowerCase().replace(/^www\./, "")) return "eventkoi";
  if (/(^|\.)(facebook\.com|fb\.com|fb\.me|messenger\.com)$/.test(host)) return "facebook";
  if (/(^|\.)(whatsapp\.com|wa\.me)$/.test(host)) return "whatsapp";
  if (/(^|\.)linkedin\.com$|^lnkd\.in$/.test(host)) return "linkedin";
  if (/(^|\.)google\.[a-z.]+$|(^|\.)bing\.com$|(^|\.)duckduckgo\.com$|(^|\.)yahoo\.com$/.test(host)) return "google";
  return "other";
}
