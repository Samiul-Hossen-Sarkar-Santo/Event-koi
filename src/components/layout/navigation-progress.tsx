"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

/**
 * Thin progress bar at the top of the page that starts the moment a link is clicked,
 * so navigation always feels responsive even when the next page is still loading.
 */
export function NavigationProgress() {
  const pathname = usePathname();
  const search = useSearchParams();
  const key = `${pathname}?${search.toString()}`;
  // The URL we were on when a link was clicked; null when nothing is loading.
  const [from, setFrom] = useState<string | null>(null);
  const keyRef = useRef(key);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const arrived = from !== null && from !== key;
  const state: "idle" | "loading" | "done" = from === null ? "idle" : arrived ? "done" : "loading";

  useEffect(() => {
    keyRef.current = key;
  }, [key]);

  // Fade the bar out shortly after the new page shows.
  useEffect(() => {
    if (!arrived) return;
    const t = setTimeout(() => setFrom(null), 300);
    return () => clearTimeout(t);
  }, [arrived]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement).closest("a");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const href = a.getAttribute("href");
      if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;
      if (timer.current) clearTimeout(timer.current);
      setFrom(keyRef.current);
      // Safety net: never leave the bar running forever.
      timer.current = setTimeout(() => setFrom(null), 10000);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  if (state === "idle") return null;
  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-0.5">
      <div
        className={
          state === "loading"
            ? "h-full w-[80%] bg-brand-500 transition-[width] duration-[8000ms] ease-out"
            : "h-full w-full bg-brand-500 opacity-0 transition-all duration-300"
        }
        style={state === "loading" ? { animation: "ek-progress 8s ease-out forwards" } : undefined}
      />
    </div>
  );
}
