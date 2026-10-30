import "server-only";
import { headers } from "next/headers";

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
