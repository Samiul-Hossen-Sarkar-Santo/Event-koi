import "server-only";
import { connectDB } from "../db";
import { RateLimit } from "../models/misc";
import { AppError } from "../errors";

/**
 * Fixed-window rate limiter backed by MongoDB (TTL-indexed collection).
 * Works across serverless instances without needing Redis.
 */
export async function hitRateLimit(key: string, limit: number, windowSeconds: number) {
  await connectDB();
  const now = Date.now();
  const windowStart = Math.floor(now / (windowSeconds * 1000)) * windowSeconds * 1000;
  const id = `${key}:${windowStart}`;
  const expiresAt = new Date(windowStart + windowSeconds * 1000);
  const doc = await RateLimit.findOneAndUpdate(
    { _id: id },
    { $inc: { count: 1 }, $setOnInsert: { expiresAt } },
    { upsert: true, returnDocument: "after", lean: true },
  );
  const count = doc?.count ?? 1;
  return {
    ok: count <= limit,
    remaining: Math.max(0, limit - count),
    retryAfterSeconds: Math.ceil((expiresAt.getTime() - now) / 1000),
  };
}

/** Throws a friendly AppError when the limit is exceeded. */
export async function enforceRateLimit(key: string, limit: number, windowSeconds: number, message?: string) {
  const r = await hitRateLimit(key, limit, windowSeconds);
  if (!r.ok) {
    const mins = Math.max(1, Math.ceil(r.retryAfterSeconds / 60));
    throw new AppError(message ?? (mins === 1 ? "Too many attempts. Please try again in 1 minute." : `Too many attempts. Please try again in ${mins} minutes.`), "RATE_LIMITED");
  }
}

/** Common limits in one place so they are easy to tune. */
export const RATE_LIMITS = {
  loginPerIp: [30, 15 * 60],
  loginPerEmail: [8, 15 * 60],
  signupPerIp: [10, 60 * 60],
  passwordResetPerIp: [10, 60 * 60],
  passwordResetPerEmail: [3, 60 * 60],
  verifyResendPerUser: [3, 60 * 60],
  questionPerUser: [10, 60 * 60],
  inquiryPerIp: [5, 60 * 60],
  reportPerUser: [10, 60 * 60],
  appealPerIp: [5, 24 * 60 * 60],
  eventCreatePerUser: [10, 24 * 60 * 60],
  uploadPerUser: [30, 60 * 60],
  favoritePerUser: [120, 60 * 60],
  // New anonymous views / register clicks counted for one event from one network address.
  // Generous enough for a campus that shares one address, low enough to stop fake numbers.
  anonViewsPerIpEvent: [40, 60 * 60],
  anonClicksPerIpEvent: [40, 60 * 60],
  // Every sponsor inquiry emails the event's team, so each event has a daily ceiling too.
  inquiryPerEvent: [20, 24 * 60 * 60],
  // The Facebook importer is a paid service (billed per record).
  facebookImportPerUser: [10, 24 * 60 * 60],
  contactPerIp: [5, 60 * 60],
  importPerUser: [20, 60 * 60],
} as const satisfies Record<string, readonly [number, number]>;
