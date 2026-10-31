"use client";

import { useEffect } from "react";

const CHANNEL = "ek-auth";

/**
 * Keeps every open tab on the same account. Cookies are shared between tabs, so
 * when you sign in, switch account or sign out in one tab, the others reload to match.
 */
export function AuthSync({ userId }: { userId: string | null }) {
  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const channel = new BroadcastChannel(CHANNEL);
    channel.postMessage({ userId });
    channel.onmessage = (e: MessageEvent<{ userId: string | null }>) => {
      if (e.data && e.data.userId !== userId) window.location.reload();
    };

    // Fallback for tabs that were asleep when the message was sent.
    const onVisible = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const res = await fetch("/api/session", { cache: "no-store" });
        const data = (await res.json()) as { userId: string | null };
        if (data.userId !== userId) window.location.reload();
      } catch {
        /* offline */
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      channel.close();
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [userId]);
  return null;
}
