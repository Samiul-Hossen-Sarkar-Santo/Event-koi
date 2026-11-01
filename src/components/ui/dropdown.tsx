"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * A <details>-based menu that also closes when you click outside it, press Escape,
 * or pick an item. Works (minus the auto-close) even before JavaScript loads.
 */
export function Dropdown({
  summary,
  summaryClassName,
  summaryLabel,
  panelClassName,
  className,
  children,
}: {
  summary: ReactNode;
  summaryClassName?: string;
  summaryLabel?: string;
  panelClassName?: string;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const close = () => {
      if (el.open) el.open = false;
    };
    const onPointer = (e: PointerEvent) => {
      if (el.open && !el.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && el.open) {
        close();
        el.querySelector("summary")?.focus();
      }
    };
    // Close other open dropdowns when this one opens.
    const onToggle = () => {
      if (el.open) {
        document.querySelectorAll<HTMLDetailsElement>("details[data-dropdown][open]").forEach((d) => {
          if (d !== el) d.open = false;
        });
      }
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    el.addEventListener("toggle", onToggle);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
      el.removeEventListener("toggle", onToggle);
    };
  }, []);

  return (
    <details ref={ref} data-dropdown className={cn("group/dd relative", className)}>
      <summary aria-label={summaryLabel} className={cn("cursor-pointer list-none [&::-webkit-details-marker]:hidden", summaryClassName)}>
        {summary}
      </summary>
      <div
        className={cn("absolute right-0 z-50 mt-2 rounded-2xl bg-surface p-2 group-open/dd:shadow-[0_16px_40px_-12px_rgb(14_26_22_/_0.35),0_0_0_1px_rgb(14_26_22_/_0.08)]", panelClassName)}
        onClick={(e) => {
          // Picking a link or a submit button closes the menu.
          if ((e.target as HTMLElement).closest("a,button")) {
            const d = ref.current;
            if (d) d.open = false;
          }
        }}
      >
        {children}
      </div>
    </details>
  );
}
