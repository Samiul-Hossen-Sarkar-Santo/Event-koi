"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { CheckCircle2, Download, Link2, Loader2, ClipboardPaste, ChevronDown } from "lucide-react";
import { importEventAction, type ImportResult } from "@/actions/events";
import { EventForm, type EventPrefill } from "./event-form";
import { buttonClass } from "@/components/ui/button";
import { controlClass } from "@/components/ui/styles";
import type { CategoryDTO } from "@/lib/types";
import type { ImportedEvent } from "@/lib/event-import";
import { cn } from "@/lib/utils";
import { useT } from "@/i18n/client";

function toPrefill(e: ImportedEvent, categories: CategoryDTO[]): EventPrefill {
  const date = (v?: string) => (v ? new Date(v) : undefined);
  const hasCategory = e.category && categories.some((c) => c.slug === e.category);
  return {
    title: e.title,
    summary: e.summary,
    description: e.description,
    startAt: date(e.startAt),
    endAt: date(e.endAt) ?? null,
    registrationDeadline: date(e.registrationDeadline) ?? null,
    mode: e.mode,
    venue: e.venue,
    city: e.city,
    registrationUrl: e.registrationUrl,
    fee: e.fee,
    eligibility: e.eligibility,
    teamSize: e.teamSize,
    prizes: e.prizes,
    category: hasCategory ? e.category : undefined,
    contact: { facebook: e.facebookUrl },
  };
}

function toFile(cover: { name: string; type: string; base64: string } | null): File | null {
  if (!cover) return null;
  try {
    const bin = atob(cover.base64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new File([bytes], cover.name, { type: cover.type });
  } catch {
    return null;
  }
}

/** New-event form with an optional importer that fills it in from a link or pasted text. */
export function NewEventWithImport({ categories }: { categories: CategoryDTO[] }) {
  const [draft, setDraft] = useState<{ prefill?: EventPrefill; cover: File | null; version: number }>({ cover: null, version: 0 });
  return (
    <>
      <EventImporter
        onImported={(event, cover) => {
          setDraft((d) => ({ prefill: toPrefill(event, categories), cover: toFile(cover), version: d.version + 1 }));
        }}
      />
      {/* Remount the form so every field starts from the imported values. Everything stays editable. */}
      <EventForm key={draft.version} categories={categories} prefill={draft.prefill} coverFile={draft.cover} />
    </>
  );
}

function EventImporter({ onImported }: { onImported: (e: ImportedEvent, cover: { name: string; type: string; base64: string } | null) => void }) {
  const { t } = useT();
  const [tab, setTab] = useState<"link" | "text">("link");
  const [open, setOpen] = useState(true);
  const [state, action, pending] = useActionState<ImportResult, FormData>(importEventAction, { ok: true });
  const handled = useRef<ImportResult | null>(null);

  useEffect(() => {
    if (state.ok && state.data && handled.current !== state) {
      handled.current = state;
      onImported(state.data.event, state.data.cover);
      setOpen(false);
    }
  }, [state, onImported]);

  const done = state.ok && state.data;
  return (
    <section className="mb-6 rounded-xl border border-brand-200 bg-brand-50/60 p-5">
      <button type="button" onClick={() => setOpen((o) => !o)} className="flex w-full items-center justify-between gap-3 text-left" aria-expanded={open}>
        <span className="flex items-center gap-2 text-base font-semibold text-ink">
          <Download className="size-5 text-brand-700" aria-hidden />
          {t("Import from Facebook or another page")}
        </span>
        <ChevronDown className={cn("size-5 text-slate-500 transition", open && "rotate-180")} aria-hidden />
      </button>
      {done && !open && (
        <p className="mt-3 flex items-start gap-2 text-sm text-emerald-800">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>
            {t("We filled in what we could find. Check every field below before you publish, and add anything that is missing.")}
            {!state.data?.cover && state.data?.event.imageUrl ? ` ${t("The cover image could not be copied, so please upload it yourself.")}` : ""}
          </span>
        </p>
      )}
      {open && (
        <div className="mt-3">
          <p className="text-sm text-slate-700">{t("Paste a public event link, or copy the event's text and paste it. We will fill in the form for you to review. Nothing is published until you press Publish.")}</p>
          <div role="tablist" className="mt-4 inline-flex rounded-lg border border-line bg-surface p-1 text-sm">
            {(
              [
                { id: "link", label: t("Link"), Icon: Link2 },
                { id: "text", label: t("Paste text"), Icon: ClipboardPaste },
              ] as const
            ).map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={tab === id}
                onClick={() => setTab(id)}
                className={cn("inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium", tab === id ? "bg-brand-700 text-white" : "text-slate-700 hover:bg-slate-100")}
              >
                <Icon className="size-4" aria-hidden /> {label}
              </button>
            ))}
          </div>
          <form action={action} className="mt-3 space-y-3">
            {tab === "link" ? (
              <label className="block">
                <span className="sr-only">{t("Event link")}</span>
                <input name="url" type="url" required placeholder="https://www.facebook.com/events/…" className={cn(controlClass, "border-line")} />
              </label>
            ) : (
              <label className="block">
                <span className="sr-only">{t("Event text")}</span>
                <textarea
                  name="text"
                  required
                  rows={7}
                  maxLength={20000}
                  placeholder={t("Paste the title, date, venue, description and registration link here…")}
                  className={cn(controlClass, "border-line leading-relaxed")}
                />
              </label>
            )}
            {!state.ok && <p className="text-sm text-red-700">{t(state.error)}</p>}
            <div className="flex flex-wrap items-center gap-3">
              <button type="submit" disabled={pending} className={buttonClass("primary", "md")}>
                {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
                {pending ? t("Reading the event…") : t("Fill in the form")}
              </button>
              <p className="text-xs text-slate-500">{t("Only import events you organize or have permission to post.")}</p>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
