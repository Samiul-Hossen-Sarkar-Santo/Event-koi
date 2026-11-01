import { connection } from "next/server";
import { getCurrentUser } from "@/server/auth/session";
import { getClientIp, getVisitorKey } from "@/server/security/request";
import { hitRateLimit } from "@/server/security/rate-limit";
import { recordSiteVisit } from "@/server/services/site-stats";

/**
 * Counts one site visit. The browser calls this once per session (see VisitBeacon).
 * Bots are ignored, and so are admins, so your own checking does not inflate the numbers.
 */
export async function POST() {
  await connection();
  try {
    const user = await getCurrentUser();
    if (user?.role === "admin") return new Response(null, { status: 204 });
    // A real person opens a handful of sessions a day; more than that from one address is noise.
    const limited = await hitRateLimit(`visit:${await getClientIp()}`, 60, 60 * 60);
    const visitor = await getVisitorKey(user?.id);
    if (visitor && limited.ok) await recordSiteVisit(visitor);
  } catch (err) {
    console.error("[visit] could not record", err);
  }
  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}
