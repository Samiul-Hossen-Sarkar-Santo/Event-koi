import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { publicSettings } from "../env";
import { classifySource } from "@/lib/traffic";
import type { TrafficSource } from "@/lib/constants";

/**
 * Best-effort client IP. On Vercel/Render the first X-Forwarded-For entry is set
 * by the platform. Behind Cloudflare, set TRUSTED_IP_HEADER=cf-connecting-ip.
 */
export async function getClientIp(): Promise<string> {
  const h = await headers();
  const custom = process.env.TRUSTED_IP_HEADER;
  if (custom) {
    const v = h.get(custom);
    if (v) return v.split(",")[0].trim().slice(0, 64);
  }
  const xff = h.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim().slice(0, 64);
  return h.get("x-real-ip")?.slice(0, 64) || "unknown";
}

export async function getUserAgent(): Promise<string> {
  const h = await headers();
  return (h.get("user-agent") || "").slice(0, 300);
}

export async function getRequestMeta() {
  const [ip, userAgent] = await Promise.all([getClientIp(), getUserAgent()]);
  return { ip, userAgent };
}

const BOT_UA = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|discord|skype|curl|wget|python|axios|node-fetch|headless|lighthouse/i;

/**
 * A stable, anonymous key for "this person" used to count each visitor once.
 * Signed-in people are keyed by account; others by a one-way hash of IP and browser
 * (the raw IP is never stored). Returns null for bots and link-preview crawlers.
 */
export async function getVisitorKey(userId?: string | null): Promise<string | null> {
  const ua = await getUserAgent();
  if (!ua || BOT_UA.test(ua)) return null;
  if (userId) return `u:${userId}`;
  const ip = await getClientIp();
  const salt = process.env.MONGODB_URI ?? "event-koi";
  return `a:${createHash("sha256").update(`${salt}|${ip}|${ua}`).digest("base64url").slice(0, 32)}`;
}

/** Where this visitor came from (category only), using the Referer header and ?utm_source=. */
export async function getTrafficSource(utmSource?: string | string[] | null): Promise<TrafficSource> {
  const h = await headers();
  let ownHost: string | null = null;
  try {
    ownHost = new URL(publicSettings().appUrl).hostname;
  } catch {
    /* ignore */
  }
  const utm = Array.isArray(utmSource) ? utmSource[0] : utmSource;
  return classifySource(h.get("referer"), utm, ownHost ?? h.get("host")?.split(":")[0] ?? null);
}
