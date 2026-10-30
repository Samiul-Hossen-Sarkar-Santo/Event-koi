import { connection } from "next/server";
import { getCurrentUser } from "@/server/auth/session";
import { exportUserData } from "@/server/services/account";
import { enforceRateLimit } from "@/server/security/rate-limit";
import { AppError } from "@/server/errors";

/** "Download my data": a JSON file with everything stored about the signed-in user. */
export async function GET() {
  await connection();
  const user = await getCurrentUser();
  if (!user) return new Response("Please sign in.", { status: 401 });
  try {
    await enforceRateLimit(`export:user:${user.id}`, 5, 3600);
  } catch (err) {
    return new Response(err instanceof AppError ? err.message : "Try again later.", { status: 429 });
  }
  const data = await exportUserData(user.id);
  const date = new Date().toISOString().slice(0, 10);
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="event-koi-data-${user.username}-${date}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
