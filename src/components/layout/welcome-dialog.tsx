"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Check, Share2, X } from "lucide-react";
import { useT } from "@/i18n/client";
import { buttonClass } from "@/components/ui/button";
import { LogoMark } from "./logo";

const SEEN_KEY = "ek_welcome_seen";

/**
 * Shown once, on someone's first visit: Event Koi is community-led, please spread the word,
 * and a note for organizers whose events were added by Santo before launch.
 * Remembered in this browser only (localStorage); never shown again after it is closed.
 */
export function WelcomeDialog() {
  const { t } = useT();
  const ref = useRef<HTMLDialogElement>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let seen = false;
    try {
      seen = Boolean(localStorage.getItem(SEEN_KEY));
    } catch {
      seen = true; // storage blocked: do not nag on every page
    }
    if (seen || navigator.webdriver) return;
    const id = window.setTimeout(() => ref.current?.showModal(), 900);
    return () => window.clearTimeout(id);
  }, []);

  function close() {
    try {
      localStorage.setItem(SEEN_KEY, new Date().toISOString());
    } catch {
      /* ignore */
    }
    ref.current?.close();
  }

  async function share() {
    const url = window.location.origin;
    const data = { title: "Event Koi?!", text: t("Every student event in Bangladesh, in one place."), url };
    try {
      if (navigator.share) await navigator.share(data);
      else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2500);
      }
    } catch {
      /* cancelled */
    }
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby="welcome-title"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
      className="welcome-dialog m-auto max-h-[calc(100dvh-2rem)] w-[min(36rem,calc(100vw-2rem))] overflow-y-auto rounded-card border-0 bg-surface p-0 shadow-[0_30px_80px_-20px_rgb(14_26_22_/_0.5)] text-ink backdrop:bg-[#0e1a16]/60"
    >
      <div className="relative bg-koi-field px-6 pb-5 pt-5 text-koi-field-ink sm:px-8 sm:pb-6 sm:pt-7">
        <button type="button" onClick={close} aria-label={t("Close")} className="press absolute right-4 top-4 flex size-10 items-center justify-center rounded-full hover:bg-white/25">
          <X className="size-5" aria-hidden />
        </button>
        <LogoMark variant="tile" className="size-11 -rotate-6 sm:size-14" />
        <h2 id="welcome-title" className="font-display mt-4 text-[2.6rem] sm:text-[3.25rem]">
          {t("Hey, welcome aboard!")}
        </h2>
      </div>
      <div className="space-y-4 px-6 py-5 text-base leading-relaxed sm:px-8 sm:py-6 sm:text-[1.0625rem]">
        <p>{t("Event Koi is a community-led project, so it only works if everyone pitches in.")}</p>
        <p>
          {t("Organizing an event, or know someone on an organizing committee? Share Event Koi with them, so their event reaches even more people.")}
        </p>
        <div className="rounded-2xl bg-gold/40 p-4 text-[0.95rem] dark:bg-gold/15">
          <p className="font-bold">{t("A note for organizers")}</p>
          <p className="mt-1">
            {t("Before launch, I am adding some real events myself so there is plenty to explore. If one of them is yours and you would rather it not be listed here, contact me and I will take it down right away. Want to run the listing yourself instead? I can hand it over to your account.")}
          </p>
          <p className="mt-2 flex flex-wrap items-baseline justify-between gap-2">
            <span className="font-semibold">{t("Santo, maker of Event Koi")}</span>
            <Link href="/contact" onClick={close} className="font-bold underline underline-offset-2">
              {t("Contact me")}
            </Link>
          </p>
        </div>
        <div className="flex flex-wrap gap-3 pt-1">
          <button type="button" onClick={share} className={buttonClass("koi", "md")}>
            {copied ? <Check className="size-4" aria-hidden /> : <Share2 className="size-4" aria-hidden />} {copied ? t("Link copied!") : t("Share Event Koi")}
          </button>
          <button type="button" onClick={close} className={buttonClass("outline", "md")} autoFocus>
            {t("Got it!")}
          </button>
        </div>
      </div>
    </dialog>
  );
}
