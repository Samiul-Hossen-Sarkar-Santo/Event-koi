import "server-only";
import { cacheLife, cacheTag } from "next/cache";

/**
 * Mark the surrounding "use cache" function as cached for a few minutes under `tag`.
 * Outside Next.js (tests, CLI scripts) caching is skipped silently.
 */
export function cacheFor(tag: string, profile: "minutes" | "hours" = "minutes") {
  try {
    if (profile === "hours") cacheLife("hours");
    else cacheLife("minutes");
    cacheTag(tag);
  } catch {
    /* not running inside Next.js */
  }
}

export const CATEGORIES_TAG = "categories";
