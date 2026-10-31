"use client";

import Link from "next/link";
import { contactAction } from "@/actions/engagement";
import { ActionForm, SubmitButton } from "@/components/ui/action-form";
import { SelectField, TextAreaField, TextField } from "@/components/ui/field";
import { useT } from "@/i18n/client";

export function ContactForm() {
  const { t } = useT();
  return (
    <ActionForm action={contactAction} keepInline toastOnSuccess={false} className="relative grid gap-4 sm:grid-cols-2" resetOnSuccess>
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          {t("Website")}<input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <TextField label="Your name" name="name" required maxLength={80} autoComplete="name" />
      <TextField label="Email" name="email" type="email" required autoComplete="email" />
      <SelectField
        className="sm:col-span-2"
        label="Topic"
        name="topic"
        options={[
          { value: "general", label: "General question" },
          { value: "support", label: "Help with my account" },
          { value: "organizer", label: "Organizer support or moderation review" },
          { value: "partnership", label: "Partnership" },
          { value: "privacy", label: "Privacy or data request" },
          { value: "legal", label: "Legal notice" },
        ]}
      />
      <TextAreaField className="sm:col-span-2" label="Message" name="message" rows={6} required maxLength={3000} />
      <p className="text-xs text-slate-500 sm:col-span-2">
        {t("We use your details only to reply.")}{" "}
        <Link href="/privacy" className="underline">
          {t("Privacy Policy")}
        </Link>
      </p>
      <div className="sm:col-span-2">
        <SubmitButton pendingText="Sending…">Send message</SubmitButton>
      </div>
    </ActionForm>
  );
}
