"use client";

import Form from "next/form";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { useT } from "@/i18n/client";
import { buttonClass } from "@/components/ui/button";

/**
 * Search in the navigation bar. Where the bar has room it is a real field; where it does not
 * (phones, tablets, a crowded bar) it is a button that opens a full-width search row under the
 * header. Both send a plain GET to /events, so they work without JavaScript too. Press "/" to search.
 */
export function HeaderSearch() {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  const inlineRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const el = e.target as HTMLElement | null;
      const typing = el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
      if (e.key === "/" && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        const inline = inlineRef.current;
        if (inline && inline.offsetParent !== null) inline.focus();
        else setOpen(true);
      }
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (open) panelRef.current?.focus();
  }, [open]);

  const placeholder = t("Search events");

  return (
    <div className="@container flex min-w-0 flex-1 justify-end">
      {/* Inline field, when the bar has room for it. */}
      <Form action="/events" role="search" className="hidden w-full max-w-xs @[11rem]:block">
        <label className="relative block">
          <span className="sr-only">{placeholder}</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 opacity-60" aria-hidden />
          <input
            ref={inlineRef}
            type="search"
            name="q"
            maxLength={100}
            placeholder={placeholder}
            className="hdr-search block h-10 w-full rounded-full border-2 border-transparent pl-10 pr-9 text-[0.95rem] outline-none transition-colors placeholder:opacity-70 focus:border-current focus-visible:outline-none"
          />
          <kbd aria-hidden className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded-md px-1.5 text-xs font-semibold opacity-50">
            /
          </kbd>
        </label>
      </Form>

      {/* Button, when it does not. */}
      <Link
        href="/events"
        prefetch={false}
        onClick={(e) => {
          e.preventDefault();
          setOpen((v) => !v);
        }}
        aria-expanded={open}
        aria-controls="header-search-panel"
        aria-label={placeholder}
        className="press hdr-link flex size-10 shrink-0 items-center justify-center rounded-full @[11rem]:hidden"
      >
        {open ? <X className="size-5" aria-hidden /> : <Search className="size-5" aria-hidden />}
      </Link>

      <div id="header-search-panel" hidden={!open} className="absolute inset-x-0 top-full bg-surface text-ink shadow-[0_20px_40px_-24px_rgb(14_26_22_/_0.5)]">
        <Form action="/events" role="search" onSubmit={() => setOpen(false)} className="mx-auto flex w-full max-w-[1320px] gap-2 px-4 py-3 sm:px-8">
          <label className="relative flex-1">
            <span className="sr-only">{placeholder}</span>
            <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted" aria-hidden />
            <input
              ref={panelRef}
              type="search"
              name="q"
              maxLength={100}
              placeholder={t("Try “hackathon”, “math olympiad” or “Dhaka”")}
              className="block h-11 w-full rounded-full border-2 border-line bg-surface pl-12 pr-4 text-base text-ink placeholder:text-slate-500 focus:border-ink focus:outline-none focus-visible:outline-none"
            />
          </label>
          <button type="submit" className={buttonClass("primary", "md")}>
            {t("Search")}
          </button>
        </Form>
      </div>
    </div>
  );
}
