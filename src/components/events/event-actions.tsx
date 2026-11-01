"use client";

import { useActionState, useEffect, useOptimistic, useState } from "react";
import Link from "next/link";
import { Heart, Share2, Link2, Check, Flag } from "lucide-react";
import { toggleFavoriteAction, reportAction } from "@/actions/engagement";
import type { ActionResult } from "@/server/errors";
import { buttonClass } from "@/components/ui/button";
import { ActionForm, SubmitButton } from "@/components/ui/action-form";
import { SelectField, TextAreaField } from "@/components/ui/field";
import { REPORT_REASONS, REPORT_REASON_LABELS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { useT } from "@/i18n/client";

export function FavoriteButton({ eventId, initial, signedIn, returnTo }: { eventId: string; initial: boolean; signedIn: boolean; returnTo: string }) {
  const [state, action, pending] = useActionState<ActionResult<{ saved: boolean }>, FormData>(toggleFavoriteAction, { ok: true });
  const confirmed = state.ok && state.data ? state.data.saved : initial;
  // Flip the heart immediately; the server result replaces it when it arrives.
  const [saved, setSaved] = useOptimistic(confirmed);
  const { t } = useT();
  if (!signedIn) {
    return (
      <Link href={`/login?next=${encodeURIComponent(returnTo)}`} className={buttonClass("outline", "md")}>
        <Heart className="size-4" aria-hidden /> {t("Save")}
      </Link>
    );
  }
  return (
    <form
      action={(fd) => {
        setSaved(!saved);
        action(fd);
      }}
    >
      <input type="hidden" name="eventId" value={eventId} />
      <button type="submit" disabled={pending} aria-pressed={saved} className={buttonClass(saved ? "secondary" : "outline", "md")}>
        <Heart className={cn("size-4", saved && "fill-brand-700 text-brand-700")} aria-hidden />
        {saved ? t("Saved") : t("Save")}
      </button>
      {!state.ok && <p className="mt-1 text-xs text-red-700">{t(state.error)}</p>}
    </form>
  );
}

export function ShareButtons({ url, title }: { url: string; title: string }) {
  const [copied, setCopied] = useState(false);
  const { t } = useT();
  // Tag shared links so organizers can see which app the visitors came from.
  const tagged = (source: string) => `${url}${url.includes("?") ? "&" : "?"}utm_source=${source}`;
  const text = encodeURIComponent(`${title} ${tagged("whatsapp")}`);
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable */
    }
  }
  async function nativeShare() {
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
      } catch {
        /* cancelled */
      }
    } else {
      await copy();
    }
  }
  const link = "press inline-flex h-10 items-center rounded-full border-2 border-line bg-surface px-4 text-sm font-semibold text-ink hover:border-ink/40";
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" onClick={nativeShare} className={link}>
        <Share2 className="mr-1.5 size-4" aria-hidden /> {t("Share")}
      </button>
      <a className={link} href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(tagged("facebook"))}`} target="_blank" rel="noopener noreferrer">
        Facebook
      </a>
      <a className={link} href={`https://wa.me/?text=${text}`} target="_blank" rel="noopener noreferrer">
        WhatsApp
      </a>
      <a className={link} href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(tagged("linkedin"))}`} target="_blank" rel="noopener noreferrer">
        LinkedIn
      </a>
      <button type="button" onClick={copy} className={link} aria-live="polite">
        {copied ? <Check className="mr-1.5 size-4 text-emerald-600" aria-hidden /> : <Link2 className="mr-1.5 size-4" aria-hidden />}
        {copied ? t("Copied") : t("Copy link")}
      </button>
    </div>
  );
}

export function ReportForm({ id, targetType, targetId, signedIn, returnTo, label: rawLabel = "Report" }: { id?: string; targetType: "event" | "user" | "question"; targetId: string; signedIn: boolean; returnTo: string; label?: string }) {
  const { t } = useT();
  const label = t(rawLabel);
  // Opened from "Report" elsewhere on the page or after signing in (…#report): show the form.
  useEffect(() => {
    if (!id || window.location.hash !== `#${id}`) return;
    const el = document.getElementById(id);
    if (el instanceof HTMLDetailsElement) {
      el.open = true;
      el.scrollIntoView({ block: "center" });
    }
  }, [id]);
  if (!signedIn) {
    return (
      <Link href={`/login?next=${encodeURIComponent(returnTo)}`} className="inline-flex items-center gap-1.5 text-sm opacity-75 hover:text-red-700 hover:opacity-100">
        <Flag className="size-4" aria-hidden /> {label}
      </Link>
    );
  }
  return (
    <details id={id} className="group scroll-mt-24">
      <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 text-sm opacity-75 hover:text-red-700 hover:opacity-100 [&::-webkit-details-marker]:hidden">
        <Flag className="size-4" aria-hidden /> {label}
      </summary>
      <div className="mt-3 rounded-2xl bg-surface p-4">
        <ActionForm action={reportAction} keepInline toastOnSuccess={false} className="space-y-3" resetOnSuccess>
          <input type="hidden" name="targetType" value={targetType} />
          <input type="hidden" name="targetId" value={targetId} />
          <SelectField label="What is wrong?" name="reason" placeholder="Choose a reason" options={REPORT_REASONS.map((r) => ({ value: r, label: REPORT_REASON_LABELS[r] }))} required />
          <TextAreaField label="Details" name="details" optional rows={3} maxLength={1000} hint="Links or facts that help moderators check quickly." />
          <SubmitButton variant="danger" size="sm" pendingText="Sending…">
            Send report
          </SubmitButton>
        </ActionForm>
      </div>
    </details>
  );
}

/**
 * Small, quiet "Report" link near the share buttons. It opens the full report form
 * further down the page (id="report"), so the option is easy to find but not in the way.
 */
export function ReportLink({ signedIn, returnTo, targetId = "report" }: { signedIn: boolean; returnTo: string; targetId?: string }) {
  const { t } = useT();
  const cls = "inline-flex items-center gap-1.5 text-sm text-muted hover:text-red-700";
  if (!signedIn) {
    return (
      <Link href={`/login?next=${encodeURIComponent(`${returnTo}#${targetId}`)}`} className={cls}>
        <Flag className="size-3.5" aria-hidden /> {t("Something wrong? Report this event")}
      </Link>
    );
  }
  return (
    <button
      type="button"
      className={cls}
      onClick={() => {
        const el = document.getElementById(targetId);
        if (el instanceof HTMLDetailsElement) {
          el.open = true;
          el.scrollIntoView({ behavior: "smooth", block: "center" });
          el.querySelector<HTMLElement>("select, textarea")?.focus({ preventScroll: true });
        }
      }}
    >
      <Flag className="size-3.5" aria-hidden /> {t("Something wrong? Report this event")}
    </button>
  );
}
