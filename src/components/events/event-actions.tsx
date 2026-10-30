"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Heart, Share2, Link2, Check, Flag } from "lucide-react";
import { toggleFavoriteAction, reportAction } from "@/actions/engagement";
import type { ActionResult } from "@/server/errors";
import { buttonClass } from "@/components/ui/button";
import { ActionForm, SubmitButton } from "@/components/ui/action-form";
import { SelectField, TextAreaField } from "@/components/ui/field";
import { REPORT_REASONS, REPORT_REASON_LABELS } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function FavoriteButton({ eventId, initial, signedIn, returnTo }: { eventId: string; initial: boolean; signedIn: boolean; returnTo: string }) {
  const [state, action, pending] = useActionState<ActionResult<{ saved: boolean }>, FormData>(toggleFavoriteAction, { ok: true });
  const saved = state.ok && state.data ? state.data.saved : initial;
  if (!signedIn) {
    return (
      <Link href={`/login?next=${encodeURIComponent(returnTo)}`} className={buttonClass("outline", "md")}>
        <Heart className="size-4" aria-hidden /> Save
      </Link>
    );
  }
  return (
    <form action={action}>
      <input type="hidden" name="eventId" value={eventId} />
      <button type="submit" disabled={pending} aria-pressed={saved} className={buttonClass(saved ? "secondary" : "outline", "md")}>
        <Heart className={cn("size-4", saved && "fill-brand-700 text-brand-700")} aria-hidden />
        {saved ? "Saved" : "Save"}
      </button>
      {!state.ok && <p className="mt-1 text-xs text-red-700">{state.error}</p>}
    </form>
  );
}

export function ShareButtons({ url, title }: { url: string; title: string }) {
  const [copied, setCopied] = useState(false);
  const text = encodeURIComponent(`${title} ${url}`);
  const enc = encodeURIComponent(url);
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
  const link = "inline-flex h-9 items-center rounded-lg border border-line bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50";
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" onClick={nativeShare} className={link}>
        <Share2 className="mr-1.5 size-4" aria-hidden /> Share
      </button>
      <a className={link} href={`https://www.facebook.com/sharer/sharer.php?u=${enc}`} target="_blank" rel="noopener noreferrer">
        Facebook
      </a>
      <a className={link} href={`https://wa.me/?text=${text}`} target="_blank" rel="noopener noreferrer">
        WhatsApp
      </a>
      <a className={link} href={`https://www.linkedin.com/sharing/share-offsite/?url=${enc}`} target="_blank" rel="noopener noreferrer">
        LinkedIn
      </a>
      <button type="button" onClick={copy} className={link} aria-live="polite">
        {copied ? <Check className="mr-1.5 size-4 text-emerald-600" aria-hidden /> : <Link2 className="mr-1.5 size-4" aria-hidden />}
        {copied ? "Copied" : "Copy link"}
      </button>
    </div>
  );
}

export function ReportForm({ targetType, targetId, signedIn, returnTo, label = "Report" }: { targetType: "event" | "user" | "question"; targetId: string; signedIn: boolean; returnTo: string; label?: string }) {
  if (!signedIn) {
    return (
      <Link href={`/login?next=${encodeURIComponent(returnTo)}`} className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-red-700">
        <Flag className="size-4" aria-hidden /> {label}
      </Link>
    );
  }
  return (
    <details className="group">
      <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 text-sm text-slate-500 hover:text-red-700 [&::-webkit-details-marker]:hidden">
        <Flag className="size-4" aria-hidden /> {label}
      </summary>
      <div className="mt-3 rounded-lg border border-line bg-white p-4">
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
