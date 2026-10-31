"use client";

import Link from "next/link";
import { askQuestionAction, sponsorInquiryAction } from "@/actions/engagement";
import { ActionForm, SubmitButton } from "@/components/ui/action-form";
import { TextAreaField, TextField } from "@/components/ui/field";
import { buttonClass } from "@/components/ui/button";
import { useT } from "@/i18n/client";

export function AskQuestionForm({ eventId, signedIn, verified, isOwner, returnTo }: { eventId: string; signedIn: boolean; verified: boolean; isOwner: boolean; returnTo: string }) {
  const { t } = useT();
  if (isOwner) return <p className="text-sm text-slate-600">{t("Questions from visitors will appear in your organizer inbox.")}</p>;
  if (!signedIn) {
    return (
      <div className="rounded-lg bg-slate-50 p-4 text-sm text-slate-700">
        <Link href={`/login?next=${encodeURIComponent(returnTo)}`} className={buttonClass("outline", "sm")}>
          {t("Sign in to ask a question")}
        </Link>
      </div>
    );
  }
  if (!verified) return <p className="rounded-lg bg-amber-50 p-4 text-sm text-amber-900">{t("Confirm your email address to ask the organizer a question.")}</p>;
  return (
    <ActionForm action={askQuestionAction} keepInline toastOnSuccess={false} className="space-y-3" resetOnSuccess>
      <input type="hidden" name="eventId" value={eventId} />
      <TextAreaField label="Your question" name="question" rows={3} maxLength={1000} required placeholder="E.g. Can first-year students take part? Is there a team size limit?" />
      <p className="text-xs text-slate-500">{t("The organizer sees your name and can reply. If they choose to publish the answer, only your first name is shown.")}</p>
      <SubmitButton pendingText="Sending…">Send question</SubmitButton>
    </ActionForm>
  );
}

export function SponsorInquiryForm({ eventId }: { eventId: string }) {
  const { t } = useT();
  return (
    <ActionForm action={sponsorInquiryAction} keepInline toastOnSuccess={false} className="grid gap-3 sm:grid-cols-2" resetOnSuccess>
      <input type="hidden" name="eventId" value={eventId} />
      {/* Honeypot: hidden from people, often filled by bots */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          {t("Website")}<input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <TextField label="Company or brand" name="company" required maxLength={120} autoComplete="organization" />
      <TextField label="Your name" name="contactName" required maxLength={80} autoComplete="name" />
      <TextField label="Email" name="email" type="email" required autoComplete="email" />
      <TextField label="Phone" name="phone" optional maxLength={30} autoComplete="tel" />
      <TextAreaField className="sm:col-span-2" label="Message" name="message" rows={4} required maxLength={2000} placeholder="What kind of sponsorship are you interested in?" />
      <p className="text-xs text-slate-500 sm:col-span-2">
        {t("Your details go to this event's organizers so they can reply.")}{" "}
        <Link href="/privacy" className="underline">
          {t("Privacy Policy")}
        </Link>
      </p>
      <div className="sm:col-span-2">
        <SubmitButton pendingText="Sending…">Send inquiry</SubmitButton>
      </div>
    </ActionForm>
  );
}
