import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Types } from "mongoose";
import { connectDB } from "../db";
import { Session } from "../models/misc";
import { User, type IUser } from "../models/user";
import { randomToken, sha256 } from "./crypto";
import type { SessionUser } from "@/lib/types";
import type { Role } from "@/lib/constants";

const isProd = process.env.NODE_ENV === "production";
/** `__Host-` prefix pins the cookie to this exact host over HTTPS (production only). */
export const SESSION_COOKIE = isProd ? "__Host-ek_session" : "ek_session";

const USER_SESSION_DAYS = 30;
const ADMIN_SESSION_HOURS = 12;

function sessionTtlMs(role: Role) {
  return role === "admin" ? ADMIN_SESSION_HOURS * 3600_000 : USER_SESSION_DAYS * 86400_000;
}

/**
 * Create a session for the user and set the cookie. Call only from Server Actions or Route Handlers.
 * With `remember: false` the cookie lasts until the browser is closed (and at most one day).
 */
export async function createSession(user: Pick<IUser, "_id" | "role">, meta: { ip?: string; userAgent?: string }, opts: { remember?: boolean } = {}) {
  await connectDB();
  const remember = opts.remember ?? true;
  const token = randomToken(32);
  const ttl = remember ? sessionTtlMs(user.role) : Math.min(sessionTtlMs(user.role), 86400_000);
  const expiresAt = new Date(Date.now() + ttl);
  await Session.create({ user: user._id, tokenHash: sha256(token), expiresAt, ip: meta.ip, userAgent: meta.userAgent });
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    path: "/",
    ...(remember ? { expires: expiresAt } : {}),
  });
}

/** Delete the current session (logout). */
export async function destroyCurrentSession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    await connectDB();
    await Session.deleteOne({ tokenHash: sha256(token) });
  }
  jar.delete(SESSION_COOKIE);
}

/** Sign the user out everywhere, optionally keeping the current session. */
export async function destroyAllSessions(userId: string | Types.ObjectId, opts: { exceptCurrent?: boolean } = {}) {
  await connectDB();
  const filter: Record<string, unknown> = { user: new Types.ObjectId(String(userId)) };
  if (opts.exceptCurrent) {
    const token = (await cookies()).get(SESSION_COOKIE)?.value;
    if (token) filter.tokenHash = { $ne: sha256(token) };
  }
  await Session.deleteMany(filter);
}

export function toSessionUser(u: Pick<IUser, "_id" | "name" | "username" | "email" | "role" | "emailVerifiedAt" | "avatar" | "organization" | "restrictions">): SessionUser {
  return {
    id: String(u._id),
    name: u.name,
    username: u.username,
    email: u.email,
    role: u.role,
    emailVerified: Boolean(u.emailVerifiedAt),
    avatarUrl: u.avatar?.url ?? null,
    organization: u.organization || null,
    restrictions: {
      canPost: u.restrictions?.canPost ?? true,
      canAsk: u.restrictions?.canAsk ?? true,
      canReport: u.restrictions?.canReport ?? true,
    },
  };
}

/**
 * The signed-in user for this request, or null. Account status is checked on every
 * request, so suspensions and bans take effect immediately. Memoized per request.
 */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token || token.length > 100) return null;
  // The session lookup depends on the current time, so it always runs at request time.
  await connection();
  await connectDB();
  const session = await Session.findOne({ tokenHash: sha256(token), expiresAt: { $gt: new Date() } }).lean();
  if (!session) return null;
  const user = await User.findById(session.user)
    .select("name username email role emailVerifiedAt avatar organization restrictions status statusUntil")
    .lean();
  if (!user) return null;
  if (user.status === "banned") return null;
  if (user.status === "suspended") {
    if (!user.statusUntil || user.statusUntil > new Date()) return null;
    // Suspension expired: restore lazily.
    await User.updateOne({ _id: user._id, status: "suspended" }, { $set: { status: "active", statusUntil: null } });
  }
  return toSessionUser(user);
});

/** Require a signed-in user or redirect to login (with a return path). */
export async function requireUser(returnTo?: string): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect(returnTo ? `/login?next=${encodeURIComponent(returnTo)}` : "/login");
  return user;
}

export async function requireRole(roles: Role[], returnTo?: string): Promise<SessionUser> {
  const user = await requireUser(returnTo);
  if (!roles.includes(user.role)) redirect("/dashboard?denied=1");
  return user;
}

export const requireOrganizer = (returnTo?: string) => requireRole(["organizer", "admin"], returnTo);
export const requireAdmin = (returnTo?: string) => requireRole(["admin"], returnTo);
