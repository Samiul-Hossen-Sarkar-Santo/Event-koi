import { connection } from "next/server";
import { getCurrentUser } from "@/server/auth/session";

/** Which account (if any) this browser is signed in as. Used to keep tabs in sync. */
export async function GET() {
  await connection();
  const user = await getCurrentUser();
  return Response.json({ userId: user?.id ?? null }, { headers: { "Cache-Control": "no-store" } });
}
