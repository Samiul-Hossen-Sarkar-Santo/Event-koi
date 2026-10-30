import { NextResponse, connection } from "next/server";
import { registrationTarget } from "@/server/services/events";
import { hitRateLimit, RATE_LIMITS } from "@/server/security/rate-limit";
import { getClientIp } from "@/server/security/request";
import { isHttpUrl } from "@/lib/utils";

/**
 * Counts a registration click and redirects to the organizer's registration page.
 * Only ever redirects to the URL stored on the event, so it cannot be used as an open redirect.
 */
export async function GET(req: Request, ctx: RouteContext<"/go/[id]">) {
  await connection();
  const { id } = await ctx.params;
  const ip = await getClientIp();
  const limit = await hitRateLimit(`click:${ip}:${id}`, ...RATE_LIMITS.clickPerIpEvent).catch(() => ({ ok: false }));
  const target = await registrationTarget(id, limit.ok);
  if (!target || !isHttpUrl(target)) {
    return NextResponse.redirect(new URL("/events", req.url), 302);
  }
  const res = NextResponse.redirect(target, 302);
  res.headers.set("Referrer-Policy", "origin");
  res.headers.set("Cache-Control", "no-store");
  res.headers.set("X-Robots-Tag", "noindex");
  return res;
}
