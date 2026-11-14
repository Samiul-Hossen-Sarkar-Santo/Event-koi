import { NextResponse, after, connection } from "next/server";
import { recordVisit, registrationTarget } from "@/server/services/events";
import { getCurrentUser } from "@/server/auth/session";
import { getClientIp, getVisitorKey } from "@/server/security/request";
import { isHttpUrl } from "@/lib/utils";

/**
 * Counts a registration click (once per person, never the organizer's own) and redirects
 * to the organizer's registration page.
 * Only ever redirects to the URL stored on the event, so it cannot be used as an open redirect.
 */
export async function GET(req: Request, ctx: RouteContext<"/go/[id]">) {
  await connection();
  const { id } = await ctx.params;
  const target = await registrationTarget(id);
  if (!target || !isHttpUrl(target.url)) {
    return NextResponse.redirect(new URL("/events", req.url), 302);
  }
  const viewer = await getCurrentUser();
  if (viewer?.id !== target.organizerId) {
    const [visitor, ip] = await Promise.all([getVisitorKey(viewer?.id), getClientIp()]);
    after(() => recordVisit(id, "register", visitor, "direct", new Date(), ip).catch(() => false));
  }
  const res = NextResponse.redirect(target.url, 302);
  res.headers.set("Referrer-Policy", "origin");
  res.headers.set("Cache-Control", "no-store");
  res.headers.set("X-Robots-Tag", "noindex");
  return res;
}
