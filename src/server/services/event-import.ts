import "server-only";
import http from "node:http";
import https from "node:https";
import zlib from "node:zlib";
import { lookup as dnsLookup, type LookupAddress } from "node:dns";
import { isIP, type LookupFunction } from "node:net";
import type { Readable } from "node:stream";
import { env } from "../env";
import { AppError } from "../errors";
import { isPublicAddress } from "../security/net";
import { fromBrightData, isFacebookUrl, parseEventHtml, parseEventText, type ImportedEvent } from "@/lib/event-import";
import { LIMITS } from "@/lib/constants";

const UA = "Mozilla/5.0 (compatible; EventKoiImporter/1.0)";
const PAGE_MAX_BYTES = 2 * 1024 * 1024;
const BRIGHTDATA_DATASET = "gd_m14sd0to1jz48ppm51"; // Facebook events

/* ------------------------------ Safe fetching ------------------------------ */
/*
 * The importer fetches links that organizers type in, so it must never be usable to
 * reach private machines (server-side request forgery). Two layers:
 *   1. assertPublicUrl: scheme, port and literal-address checks with friendly errors.
 *   2. guardedLookup: the connection itself only ever goes to an address that was
 *      checked, so a hostname cannot pass the check and then resolve somewhere
 *      private a moment later (DNS rebinding).
 * Redirects are followed by hand and every hop goes through both layers again.
 */

const BLOCKED = "That link cannot be imported.";
const UNREACHABLE = "We could not reach that website. Check the link and try again.";

function assertPublicUrl(raw: string): URL {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new AppError("That does not look like a valid link.");
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new AppError("Only http and https links can be imported.");
  if (url.username || url.password) throw new AppError(BLOCKED);
  if (url.port && url.port !== "80" && url.port !== "443") throw new AppError(BLOCKED);
  const host = url.hostname.replace(/^\[|\]$/g, "").replace(/\.$/, "").toLowerCase();
  if (!host || host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal")) throw new AppError(BLOCKED);
  if (isIP(host) && !isPublicAddress(host)) throw new AppError(BLOCKED);
  return url;
}

/** DNS lookup that refuses to hand back any non-public address. Used for the real connection. */
const guardedLookup: LookupFunction = (hostname, options, callback) => {
  dnsLookup(hostname, { ...options, all: true }, (err, result) => {
    const addresses = (Array.isArray(result) ? result : []) as LookupAddress[];
    if (err || !addresses.length) return callback(err ?? new Error("ENOTFOUND"), "", 0);
    if (addresses.some((a) => !isPublicAddress(a.address))) {
      return callback(Object.assign(new Error("Blocked non-public address"), { code: "EK_BLOCKED" }), "", 0);
    }
    if (options.all) callback(null, addresses);
    else callback(null, addresses[0].address, addresses[0].family);
  });
};

type RawResponse = { status: number; location: string | null; type: string; body: Buffer };

/** One GET request (no redirects) with a pinned DNS lookup, a timeout and a size cap on the decoded body. */
function guardedGet(url: URL, opts: { maxBytes: number; accept: string; timeoutMs: number }): Promise<RawResponse> {
  return new Promise((resolve, reject) => {
    const req = (url.protocol === "https:" ? https : http).request(
      url,
      {
        method: "GET",
        agent: false,
        lookup: guardedLookup,
        signal: AbortSignal.timeout(opts.timeoutMs),
        headers: { "user-agent": UA, accept: opts.accept, "accept-language": "en-US,en;q=0.8,bn;q=0.6", "accept-encoding": "gzip, deflate, br" },
      },
      (res) => {
        const status = res.statusCode ?? 0;
        const location = typeof res.headers.location === "string" ? res.headers.location : null;
        if (status < 200 || status >= 300) {
          res.resume();
          return resolve({ status, location, type: "", body: Buffer.alloc(0) });
        }
        const tooLarge = () => {
          req.destroy();
          reject(new AppError("That file is too large to import."));
        };
        if (Number(res.headers["content-length"] ?? 0) > opts.maxBytes) return tooLarge();
        const encoding = String(res.headers["content-encoding"] ?? "").trim().toLowerCase();
        const body: Readable =
          encoding === "gzip" || encoding === "x-gzip"
            ? res.pipe(zlib.createGunzip())
            : encoding === "deflate"
              ? res.pipe(zlib.createInflate())
              : encoding === "br"
                ? res.pipe(zlib.createBrotliDecompress())
                : res;
        const chunks: Buffer[] = [];
        let size = 0;
        body.on("data", (chunk: Buffer) => {
          size += chunk.length;
          if (size > opts.maxBytes) return tooLarge();
          chunks.push(chunk);
        });
        body.on("end", () => resolve({ status, location, type: String(res.headers["content-type"] ?? ""), body: Buffer.concat(chunks) }));
        body.on("error", reject);
        res.on("error", reject);
        res.on("aborted", () => reject(new Error("aborted")));
      },
    );
    req.on("error", reject);
    req.end();
  });
}

/** GET a public URL with redirects re-checked, a timeout and a size cap. */
async function safeFetch(raw: string, opts: { maxBytes: number; accept: string; timeoutMs?: number }): Promise<{ url: string; type: string; body: Buffer }> {
  let current = raw;
  for (let hop = 0; hop < 5; hop++) {
    const url = assertPublicUrl(current);
    const res = await guardedGet(url, { maxBytes: opts.maxBytes, accept: opts.accept, timeoutMs: opts.timeoutMs ?? 10_000 }).catch((err: unknown) => {
      if (err instanceof AppError) throw err;
      throw new AppError((err as { code?: string })?.code === "EK_BLOCKED" ? BLOCKED : UNREACHABLE);
    });
    if (res.status >= 300 && res.status < 400 && res.location) {
      try {
        current = new URL(res.location, url).toString();
      } catch {
        throw new AppError(UNREACHABLE);
      }
      continue;
    }
    if (res.status < 200 || res.status >= 300) throw new AppError("That page could not be opened (it may be private or need a login).");
    return { url: url.toString(), type: res.type, body: res.body };
  }
  throw new AppError("That link redirects too many times.");
}

/** Exposed for tests only. */
export const __test = { assertPublicUrl, guardedLookup, guardedGet };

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
