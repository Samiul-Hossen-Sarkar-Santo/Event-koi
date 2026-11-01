"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/utils";

export type HeroWord = {
  /** Category slug, or "" for all events. */
  slug: string;
  /** English key for the big word (translated here). */
  word: string;
  /** English key for the chip label. */
  chip: string;
  count: number;
  countText: string;
  next: { title: string; slug: string; when: string; where: string } | null;
};

/**
 * The name is the question: "Event koi?!" is Bangla for "Where's the event?!".
 * Pick a kind of event and the headline asks for it, and the line underneath answers
 * with what is really listed right now. Without JavaScript the chips are plain links.
 */
export function HeroAsk({ words, lead }: { words: HeroWord[]; lead?: ReactNode }) {
  const { t } = useT();
  const [active, setActive] = useState(0);
  const current = words[active] ?? words[0];
  const lineRef = useRef<HTMLSpanElement>(null);

  // Shrink the first line only if a long word would not fit the column.
  useLayoutEffect(() => {
    const el = lineRef.current;
    if (!el) return;
    const fit = () => {
      el.style.fontSize = "";
      const parent = el.parentElement;
      if (!parent) return;
      const room = parent.clientWidth;
      if (el.scrollWidth > room) el.style.fontSize = `${Math.floor((parseFloat(getComputedStyle(el).fontSize) * room) / el.scrollWidth) - 1}px`;
    };
    fit();
    const ro = new ResizeObserver(fit);
    if (el.parentElement) ro.observe(el.parentElement);
    return () => ro.disconnect();
  }, [active]);

  const href = current.slug ? `/events?category=${current.slug}` : "/events";

  return (
    <>
      <h1 className="font-display relative z-10 text-[22vw] leading-[0.84] sm:text-[17vw] lg:text-[clamp(7rem,13.2vw,14.5rem)]">
        <span ref={lineRef} key={current.word} className="hero-word block whitespace-nowrap text-white">
          {t(current.word)}
        </span>{" "}
        <span className="block whitespace-nowrap text-koi-field-ink">{t("koi?!")}</span>
      </h1>

      {lead && <div className="relative z-10 mt-5 lg:hidden">{lead}</div>}
      <div className="relative z-10 mt-8 lg:mt-10">
        <p className="mb-3 font-semibold text-koi-field-ink" id="hero-ask-label">
          {t("What are you after?")}
        </p>
        <div role="radiogroup" aria-labelledby="hero-ask-label" className="flex flex-wrap gap-2">
          {words.map((w, i) => (
            <Link
              key={w.slug || "all"}
              href={w.slug ? `/events?category=${w.slug}` : "/events"}
              role="radio"
              aria-checked={i === active}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                e.preventDefault();
                setActive(i);
              }}
              onKeyDown={(e) => {
                if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                  e.preventDefault();
                  const next = (i + (e.key === "ArrowRight" ? 1 : words.length - 1)) % words.length;
                  setActive(next);
                  (e.currentTarget.parentElement?.children[next] as HTMLElement | undefined)?.focus();
                }
              }}
              className={cn(
                "press inline-flex h-11 items-center rounded-full px-4 font-semibold",
                i === active ? "bg-[#0e1a16] text-white" : "bg-white/25 text-koi-field-ink hover:bg-white/45",
              )}
            >
              {t(w.chip)}
            </Link>
          ))}
        </div>
        <p aria-live="polite" className="mt-5 min-h-[3.5rem] max-w-xl text-lg text-koi-field-ink">
          {current.count > 0 && current.next ? (
            <>
              <span className="font-bold">{current.countText}</span>{" "}
              {t("Next up:")}{" "}
              <Link href={`/events/${current.next.slug}`} className="font-semibold underline decoration-2 underline-offset-4 hover:decoration-white">
                {current.next.title}
              </Link>
              , {current.next.when}
              {current.next.where ? `, ${current.next.where}` : ""}.{" "}
              <Link href={href} className="inline-flex items-center gap-0.5 font-semibold underline decoration-2 underline-offset-4 hover:decoration-white">
                {t("See them all")}
                <ArrowUpRight className="size-4" aria-hidden />
              </Link>
            </>
          ) : (
            <>{t("Nothing listed here right now. Check back soon, or post one yourself!")}</>
          )}
        </p>
      </div>
    </>
  );
}
