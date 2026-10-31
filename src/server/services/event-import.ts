import "server-only";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { env } from "../env";
import { AppError } from "../errors";
import { fromBrightData, isFacebookUrl, parseEventHtml, parseEventText, type ImportedEvent } from "@/lib/event-import";
import { LIMITS } from "@/lib/constants";

const UA = "Mozilla/5.0 (compatible; EventKoiImporter/1.0)";
const PAGE_MAX_BYTES = 2 * 1024 * 1024;
const BRIGHTDATA_DATASET = "gd_m14sd0to1jz48ppm51"; // Facebook events

/* ------------------------------ Safe fetching ------------------------------ */

function isPrivateAddress(ip: string): boolean {
  if (isIP(ip) === 4) {
    const [a, b] = ip.split(".").map(Number);
    return (
      a === 0 || a === 10 || a === 127 || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 192 && b === 0) || (a === 198 && (b === 18 || b === 19)) || a >= 224
    );
  }
  const v = ip.toLowerCase();
  if (v === "::" || v === "::1") return true;
  if (v.startsWith("::ffff:")) return isPrivateAddress(v.slice(7));
  return /^(fc|fd|fe8|fe9|fea|feb|ff)/.test(v);
}

async function assertPublicUrl(raw: string): Promise<URL> {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new AppError("That does not look like a valid link.");
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new AppError("Only http and https links can be imported.");
  if (url.username || url.password) throw new AppError("That link cannot be imported.");
  if (url.port && url.port !== "80" && url.port !== "443") throw new AppError("That link cannot be imported.");
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (host === "localhost" || host.endsWith(".local") || host.endsWith(".internal")) throw new AppError("That link cannot be imported.");
  const addrs = isIP(host) ? [{ address: host }] : await lookup(host, { all: true }).catch(() => []);
  if (!addrs.length) throw new AppError("We could not reach that website. Check the link and try again.");
  if (addrs.some((a) => isPrivateAddress(a.address))) throw new AppError("That link cannot be imported.");
  return url;
}

/** GET a public URL with redirects re-checked, a timeout and a size cap. */
async function safeFetch(raw: string, opts: { maxBytes: number; accept: string; timeoutMs?: number }): Promise<{ url: string; type: string; body: Buffer }> {
  let current = raw;
  for (let hop = 0; hop < 5; hop++) {
    const url = await assertPublicUrl(current);
    const res = await fetch(url, {
      redirect: "manual",
      headers: { "user-agent": UA, accept: opts.accept, "accept-language": "en-US,en;q=0.8,bn;q=0.6" },
      signal: AbortSignal.timeout(opts.timeoutMs ?? 10_000),
    }).catch(() => {
      throw new AppError("We could not reach that website. Check the link and try again.");
    });
    if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
      current = new URL(res.headers.get("location")!, url).toString();
      continue;
    }
    if (!res.ok || !res.body) throw new AppError("That page could not be opened (it may be private or need a login).");
    const len = Number(res.headers.get("content-length") ?? 0);
    if (len > opts.maxBytes) throw new AppError("That file is too large to import.");
    const chunks: Buffer[] = [];
    let size = 0;
    const reader = res.body.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > opts.maxBytes) {
        await reader.cancel();
        throw new AppError("That file is too large to import.");
      }
      chunks.push(Buffer.from(value));
    }
    return { url: url.toString(), type: res.headers.get("content-type") ?? "", body: Buffer.concat(chunks) };
  }
  throw new AppError("That link redirects too many times.");
}

/* ------------------------------ Sources ------------------------------ */

async function brightData(url: string, token: string): Promise<ImportedEvent> {
  const headers = { authorization: `Bearer ${token}`, "content-type": "application/json" };
  const res = await fetch(`https://api.brightdata.com/datasets/v3/scrape?dataset_id=${BRIGHTDATA_DATASET}&include_errors=true`, {
    method: "POST",
    headers,
    body: JSON.stringify({ input: [{ url }] }),
    signal: AbortSignal.timeout(55_000),
  }).catch(() => null);
  if (!res) throw new AppError("The Facebook importer timed out. Try again, or paste the event text instead.");
  if (res.status === 401 || res.status === 403) throw new AppError("The Facebook importer is not set up correctly. Paste the event text instead.");
  let data: unknown = await res.json().catch(() => null);
  // Long jobs return a snapshot id instead of data. Poll briefly for it.
  const snapshot = data && typeof data === "object" && !Array.isArray(data) ? (data as { snapshot_id?: string }).snapshot_id : undefined;
  if (snapshot) {
    data = null;
    for (let i = 0; i < 8 && !data; i++) {
      await new Promise((r) => setTimeout(r, 4000));
      const snap = await fetch(`https://api.brightdata.com/datasets/v3/snapshot/${encodeURIComponent(snapshot)}?format=json`, { headers, signal: AbortSignal.timeout(10_000) }).catch(() => null);
      if (snap?.status === 200) data = await snap.json().catch(() => null);
    }
  }
  const rec = Array.isArray(data) ? data[0] : data;
  if (!rec || typeof rec !== "object" || (rec as { error?: unknown }).error || !(rec as { name?: unknown }).name) {
    throw new AppError("We could not read that Facebook event. Make sure it is public, or paste the event text instead.");
  }
  return fromBrightData(rec as Record<string, unknown>);
}

/** Import an event from a link. Facebook links use Bright Data when a token is configured. */
export async function importFromUrl(raw: string): Promise<ImportedEvent> {
  const link = raw.trim();
  const token = env().BRIGHTDATA_API_TOKEN;
  if (isFacebookUrl(link)) {
    if (token) return withSource(await brightData(link, token), link);
    // Without a scraping service Facebook usually serves a login wall, but public pages sometimes expose Open Graph tags.
    const page = await safeFetch(link, { maxBytes: PAGE_MAX_BYTES, accept: "text/html" }).catch(() => null);
    const parsed = page && /html/i.test(page.type) ? parseEventHtml(page.body.toString("utf8"), page.url) : null;
    if (!parsed?.title || /log in|facebook$/i.test(parsed.title)) {
      throw new AppError("Facebook only shows event details to signed-in people, so we could not read this link. Open the event, copy its text, and paste it in the “Paste text” tab instead.");
    }
    return withSource(parsed, link);
  }
  const page = await safeFetch(link, { maxBytes: PAGE_MAX_BYTES, accept: "text/html,application/xhtml+xml" });
  if (!/html/i.test(page.type)) throw new AppError("That link is not a web page we can read.");
  const parsed = parseEventHtml(page.body.toString("utf8"), page.url);
  if (!parsed.title) throw new AppError("We could not find event details on that page. Try pasting the event text instead.");
  return parsed;
}

function withSource(e: ImportedEvent, link: string): ImportedEvent {
  // A Facebook event link is a sensible public contact link for the event.
  return { ...e, facebookUrl: e.facebookUrl ?? link };
}

export function importFromText(text: string): ImportedEvent {
  const parsed = parseEventText(text);
  if (!parsed.title && !parsed.startAt) throw new AppError("We could not find event details in that text.");
  return parsed;
}

/** Download a cover image for the form. Returns null when it cannot be used. */
export async function fetchCoverImage(imageUrl: string | undefined): Promise<{ name: string; type: string; base64: string } | null> {
  if (!imageUrl) return null;
  try {
    const img = await safeFetch(imageUrl, { maxBytes: LIMITS.coverMaxBytes, accept: "image/jpeg,image/png,image/webp", timeoutMs: 10_000 });
    const type = img.type.split(";")[0].trim().toLowerCase();
    if (!["image/jpeg", "image/png", "image/webp"].includes(type)) return null;
    const ext = type === "image/png" ? "png" : type === "image/webp" ? "webp" : "jpg";
    return { name: `imported-cover.${ext}`, type, base64: img.body.toString("base64") };
  } catch {
    return null;
  }
}
