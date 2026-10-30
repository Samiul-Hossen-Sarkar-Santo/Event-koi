import mongoose from "mongoose";
import { connection } from "next/server";
import { connectDB } from "@/server/db";

/** Health check for uptime monitors (and keeping free hosts warm). */
export async function GET() {
  await connection();
  try {
    await connectDB();
    await mongoose.connection.db?.admin().ping();
    return Response.json({ ok: true, db: "up", time: new Date().toISOString() }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ ok: false, db: "down" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
