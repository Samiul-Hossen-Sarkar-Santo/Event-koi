"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { ImagePlus, Plus, Trash2 } from "lucide-react";
import { createEventAction, updateEventAction } from "@/actions/events";
import { ActionForm, SubmitButton, useFormState } from "@/components/ui/action-form";
import { CheckboxField, SelectField, TextAreaField, TextField } from "@/components/ui/field";
import { controlClass } from "@/components/ui/styles";
import { EVENT_MODE_LABELS, EVENT_MODES, LIMITS, SPONSOR_TIERS, type SponsorTier } from "@/lib/constants";
import { toLocalInputValue } from "@/lib/datetime";
import type { CategoryDTO, EventDetailDTO } from "@/lib/types";
import { cn } from "@/lib/utils";

type Speaker = { name: string; title: string };
type Sponsor = { name: string; website: string; tier: SponsorTier };
type Faq = { question: string; answer: string };

export function EventForm({ categories, event }: { categories: CategoryDTO[]; event?: EventDetailDTO }) {
  const isEdit = Boolean(event);
  const [mode, setMode] = useState(event?.mode ?? "in_person");
  const [speakers, setSpeakers] = useState<Speaker[]>(event?.speakers ?? []);
  const [sponsors, setSponsors] = useState<Sponsor[]>(event?.sponsors ?? []);
  const [faqs, setFaqs] = useState<Faq[]>(event?.faqs ?? []);
  const [preview, setPreview] = useState<string | null>(null);
  const [removeCover, setRemoveCover] = useState(false);
  const currentCover = removeCover ? null : (preview ?? event?.coverUrl ?? null);

  return (
    <ActionForm action={isEdit ? updateEventAction : createEventAction} className="space-y-6">
      {event && <input type="hidden" name="id" value={event.id} />}
      <input type="hidden" name="speakers" value={JSON.stringify(speakers.filter((s) => s.name.trim()))} />
      <input type="hidden" name="sponsors" value={JSON.stringify(sponsors.filter((s) => s.name.trim()))} />
      <input type="hidden" name="faqs" value={JSON.stringify(faqs.filter((f) => f.question.trim() && f.answer.trim()))} />
      <ListErrors />

      <Section title="Basics" description="What people see first in search results and on social media.">
        <TextField label="Event title" name="title" defaultValue={event?.title} required maxLength={LIMITS.titleMax} placeholder="e.g. Inter-University Hackathon 2026" />
        <TextAreaField
          label="Short summary"
          name="summary"
          defaultValue={event?.summary}
          required
          rows={2}
          maxLength={LIMITS.summaryMax}
          hint="One or two sentences. Used on event cards and link previews."
        />
        <SelectField
          label="Category"
          name="category"
          defaultValue={event?.category}
          required
          placeholder="Choose a category"
          options={categories.map((c) => ({ value: c.slug, label: c.name }))}
          hint={
            <>
              Not listed? Choose “Other” and{" "}
              <a href="#suggest-category" className="underline">
                suggest a new category
              </a>
              .
            </>
          }
        />
        <TextAreaField label="Full description" name="description" defaultValue={event?.description} required rows={8} maxLength={LIMITS.descriptionMax} hint="Plain text. Leave a blank line between paragraphs." />
      </Section>

      <Section title="When and where" description="Times are in Bangladesh time (GMT+6).">
        <div className="grid gap-4 sm:grid-cols-3">
          <TextField label="Starts" name="startAt" type="datetime-local" defaultValue={toLocalInputValue(event?.startAt)} required />
          <TextField label="Ends" name="endAt" type="datetime-local" defaultValue={toLocalInputValue(event?.endAt)} optional />
          <TextField label="Registration deadline" name="registrationDeadline" type="datetime-local" defaultValue={toLocalInputValue(event?.registrationDeadline)} optional />
        </div>
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium text-slate-800">Format</legend>
          <div className="flex flex-wrap gap-2">
            {EVENT_MODES.map((m) => (
              <label key={m} className={cn("cursor-pointer rounded-lg border px-4 py-2 text-sm font-medium", mode === m ? "border-brand-600 bg-brand-50 text-brand-800" : "border-line bg-white text-slate-700")}>
                <input type="radio" name="mode" value={m} checked={mode === m} onChange={() => setMode(m)} className="sr-only" />
                {EVENT_MODE_LABELS[m]}
              </label>
            ))}
          </div>
        </fieldset>
        {mode !== "online" && (
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Venue" name="venue" defaultValue={event?.venue} required maxLength={200} placeholder="e.g. Main Auditorium, BUP" />
            <TextField label="City" name="city" defaultValue={event?.city} optional maxLength={80} placeholder="e.g. Dhaka" />
          </div>
        )}
      </Section>

      <Section title="Registration" description="Event Koi sends people to your own registration page (Google Form, website, etc.).">
        <TextField label="Registration link" name="registrationUrl" type="url" defaultValue={event?.registrationUrl} optional placeholder="https://forms.gle/…" />
        <div className="grid gap-4 sm:grid-cols-3">
          <TextField label="Fee" name="fee" defaultValue={event?.fee} optional maxLength={60} placeholder="Free, or BDT 500 per team" />
          <TextField label="Eligibility" name="eligibility" defaultValue={event?.eligibility} optional maxLength={300} placeholder="University students" />
          <TextField label="Team size" name="teamSize" defaultValue={event?.teamSize} optional maxLength={60} placeholder="1 to 3 members" />
        </div>
      </Section>

      <Section title="Cover image" description="Shown at the top of your event and in link previews. Landscape works best (1200 × 630).">
        <div className="flex flex-wrap items-start gap-5">
          <div className="flex h-36 w-64 items-center justify-center overflow-hidden rounded-lg border border-dashed border-slate-300 bg-slate-50">
            {currentCover ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={currentCover} alt="" className="h-full w-full object-cover" />
            ) : (
              <ImagePlus className="size-8 text-slate-400" aria-hidden />
            )}
          </div>
          <div className="space-y-2">
            <input
              type="file"
              name="cover"
              accept="image/jpeg,image/png,image/webp"
              className="block text-sm text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-sm file:font-medium hover:file:bg-slate-200"
              onChange={(e) => {
                const f = e.target.files?.[0];
                setPreview(f ? URL.createObjectURL(f) : null);
                if (f) setRemoveCover(false);
              }}
            />
            <p className="text-xs text-slate-500">JPG, PNG or WebP, up to 4 MB. Only upload images you have the right to use.</p>
            {event?.coverUrl && (
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input type="checkbox" name="removeCover" checked={removeCover} onChange={(e) => setRemoveCover(e.target.checked)} className="size-4 accent-brand-700" />
                Remove current image
              </label>
            )}
          </div>
        </div>
      </Section>

      <Section title="Details" description="Optional, but complete pages get more registrations.">
        <TextAreaField label="Prizes" name="prizes" defaultValue={event?.prizes} optional rows={3} maxLength={LIMITS.longTextMax} />
        <TextAreaField label="Schedule" name="schedule" defaultValue={event?.schedule} optional rows={4} maxLength={LIMITS.longTextMax} placeholder={"9:00 AM  Registration\n10:00 AM  Opening ceremony"} />
        <TextAreaField label="Rules" name="rules" defaultValue={event?.rules} optional rows={4} maxLength={LIMITS.longTextMax} />
      </Section>

      <Section title="Speakers and judges">
        <Repeater
          items={speakers}
          setItems={setSpeakers}
          blank={{ name: "", title: "" }}
          addLabel="Add person"
          render={(s, update) => (
            <div className="grid flex-1 gap-2 sm:grid-cols-2">
              <input aria-label="Name" className={cn(controlClass, "border-line")} placeholder="Name" value={s.name} maxLength={100} onChange={(e) => update({ ...s, name: e.target.value })} />
              <input aria-label="Role or title" className={cn(controlClass, "border-line")} placeholder="Role, e.g. Head Judge, Google" value={s.title} maxLength={150} onChange={(e) => update({ ...s, title: e.target.value })} />
            </div>
          )}
        />
      </Section>

      <Section title="Sponsors and partners">
        <Repeater
          items={sponsors}
          setItems={setSponsors}
          blank={{ name: "", website: "", tier: "partner" as SponsorTier }}
          addLabel="Add sponsor"
          render={(s, update) => (
            <div className="grid flex-1 gap-2 sm:grid-cols-[1fr_1fr_140px]">
              <input aria-label="Sponsor name" className={cn(controlClass, "border-line")} placeholder="Sponsor name" value={s.name} maxLength={100} onChange={(e) => update({ ...s, name: e.target.value })} />
              <input aria-label="Sponsor website" className={cn(controlClass, "border-line")} placeholder="https://" value={s.website} maxLength={500} onChange={(e) => update({ ...s, website: e.target.value })} />
              <select aria-label="Tier" className={cn(controlClass, "border-line capitalize")} value={s.tier} onChange={(e) => update({ ...s, tier: e.target.value as SponsorTier })}>
                {SPONSOR_TIERS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          )}
        />
        <p className="text-xs text-slate-500">Only list sponsors who have agreed to be named.</p>
      </Section>

      <Section title="FAQs">
        <Repeater
          items={faqs}
          setItems={setFaqs}
          blank={{ question: "", answer: "" }}
          addLabel="Add question"
          render={(f, update) => (
            <div className="grid flex-1 gap-2">
              <input aria-label="Question" className={cn(controlClass, "border-line")} placeholder="Question" value={f.question} maxLength={300} onChange={(e) => update({ ...f, question: e.target.value })} />
              <textarea aria-label="Answer" className={cn(controlClass, "border-line")} placeholder="Answer" rows={2} value={f.answer} maxLength={2000} onChange={(e) => update({ ...f, answer: e.target.value })} />
            </div>
          )}
        />
      </Section>

      <Section title="Public contact details" description="Optional. Shown on the event page so participants can reach you.">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Email" name="contactEmail" type="email" defaultValue={event?.contact.email} optional />
          <TextField label="Phone" name="contactPhone" type="tel" defaultValue={event?.contact.phone} optional maxLength={30} />
          <TextField label="Website" name="contactWebsite" type="url" defaultValue={event?.contact.website} optional placeholder="https://" />
          <TextField label="Facebook page" name="contactFacebook" type="url" defaultValue={event?.contact.facebook} optional placeholder="https://facebook.com/…" />
        </div>
      </Section>

      <div className="sticky bottom-0 z-10 -mx-4 border-t border-line bg-white/95 px-4 py-4 backdrop-blur sm:mx-0 sm:rounded-xl sm:border">
        {!isEdit && (
          <CheckboxField
            className="mb-4"
            name="confirmRights"
            required
            label={
              <>
                I am authorised to publish this event, the information is accurate, and I have the rights to any images and names I use. I agree to the{" "}
                <Link href="/terms#organizers" target="_blank" className="underline">
                  organizer terms
                </Link>
                .
              </>
            }
          />
        )}
        <div className="flex flex-wrap items-center gap-3">
          <SubmitButton name="publish" value="publish" size="lg" pendingText="Saving…">
            {isEdit ? (event?.status === "draft" ? "Publish" : "Save changes") : "Publish event"}
          </SubmitButton>
          {(!isEdit || event?.status === "draft") && (
            <SubmitButton name="publish" value="draft" variant="outline" size="lg" pendingText="Saving…">
              Save as draft
            </SubmitButton>
          )}
          {isEdit && event?.status === "published" && (
            <SubmitButton name="publish" value="draft" variant="ghost" size="lg" pendingText="Saving…">
              Unpublish (move to drafts)
            </SubmitButton>
          )}
        </div>
      </div>
    </ActionForm>
  );
}

function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-line bg-white p-5 shadow-xs">
      <h2 className="text-base font-semibold text-ink">{title}</h2>
      {description && <p className="mt-0.5 text-sm text-slate-600">{description}</p>}
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  );
}

function Repeater<T>({
  items,
  setItems,
  blank,
  addLabel,
  render,
}: {
  items: T[];
  setItems: (v: T[]) => void;
  blank: T;
  addLabel: string;
  render: (item: T, update: (v: T) => void) => ReactNode;
}) {
  return (
    <div className="space-y-3">
      {items.map((item, i) => (
        <div key={i} className="flex items-start gap-2">
          {render(item, (v) => setItems(items.map((x, j) => (j === i ? v : x))))}
          <button type="button" onClick={() => setItems(items.filter((_, j) => j !== i))} className="mt-1 rounded-md p-2 text-slate-400 hover:bg-red-50 hover:text-red-600" aria-label="Remove">
            <Trash2 className="size-4" aria-hidden />
          </button>
        </div>
      ))}
      {items.length < LIMITS.listMax && (
        <button type="button" onClick={() => setItems([...items, { ...blank }])} className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline">
          <Plus className="size-4" aria-hidden /> {addLabel}
        </button>
      )}
    </div>
  );
}

/** Errors for the JSON list fields, which have no visible input of their own. */
function ListErrors() {
  const state = useFormState();
  if (state.ok || !state.fieldErrors) return null;
  const msgs = Object.entries(state.fieldErrors)
    .filter(([k]) => k.startsWith("speakers") || k.startsWith("sponsors") || k.startsWith("faqs"))
    .map(([k, v]) => `${k.split(".")[0]}: ${v}`);
  if (!msgs.length) return null;
  return (
    <ul className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-800">
      {msgs.map((m) => (
        <li key={m}>{m}</li>
      ))}
    </ul>
  );
}
