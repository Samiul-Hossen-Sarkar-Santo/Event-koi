"use client";

import Link from "next/link";
import { useState } from "react";
import { appealAction, forgotPasswordAction, loginAction, resetPasswordAction, signupAction } from "@/actions/auth";
import { ActionForm, SubmitButton } from "@/components/ui/action-form";
import { CheckboxField, PasswordField, TextAreaField, TextField } from "@/components/ui/field";
import { cn } from "@/lib/utils";
import { useT } from "@/i18n/client";

export function LoginForm({ next }: { next?: string }) {
  const { t } = useT();
  return (
    <ActionForm action={loginAction} className="space-y-4">
      {next && <input type="hidden" name="next" value={next} />}
      <TextField label="Email" name="email" type="email" autoComplete="email" required autoFocus />
      <PasswordField label="Password" name="password" autoComplete="current-password" required />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <CheckboxField name="remember" defaultChecked label="Keep me signed in" />
        <Link href="/forgot-password" className="text-sm font-medium text-brand-700 hover:underline">
          {t("Forgot password?")}
        </Link>
      </div>
      <SubmitButton className="w-full" size="lg" pendingText="Signing in…">
        Sign in
      </SubmitButton>
    </ActionForm>
  );
}

export function SignupForm({ initialRole }: { initialRole: "user" | "organizer" }) {
  const [role, setRole] = useState(initialRole);
  const { t } = useT();
  return (
    <ActionForm action={signupAction} className="space-y-4">
      <fieldset>
        <legend className="mb-2 text-sm font-medium text-slate-800">{t("I want to")}</legend>
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              { value: "user", title: t("Find events"), text: t("Browse, save and ask questions") },
              { value: "organizer", title: t("Post events"), text: t("For clubs and organizers") },
            ] as const
          ).map((o) => (
            <label
              key={o.value}
              className={cn(
                "cursor-pointer rounded-lg border p-3 text-sm transition",
                role === o.value ? "border-brand-600 bg-brand-50 ring-2 ring-brand-600/20" : "border-line bg-surface hover:bg-slate-50",
              )}
            >
              <input type="radio" name="role" value={o.value} checked={role === o.value} onChange={() => setRole(o.value)} className="sr-only" />
              <span className="block font-semibold text-ink">{o.title}</span>
              <span className="block text-xs text-slate-600">{o.text}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <TextField label="Full name" name="name" autoComplete="name" required maxLength={80} />
      {role === "organizer" && (
        <TextField label="Club or organization" name="organization" optional maxLength={120} hint="Shown on your events, e.g. “BUP ICT Club”." autoComplete="organization" />
      )}
      <TextField label="Username" name="username" autoComplete="username" required maxLength={30} hint="Letters, numbers and underscores. Shown on your public profile." />
      <TextField label="Email" name="email" type="email" autoComplete="email" required />
      <PasswordField label="Password" name="password" autoComplete="new-password" required minLength={8} hint="At least 8 characters with a letter and a number." />
      <PasswordField label="Confirm password" name="confirm" autoComplete="new-password" required minLength={8} />
      <div className="space-y-3 rounded-lg bg-slate-50 p-3">
        <CheckboxField
          name="acceptTerms"
          required
          label={
            <>
              {t("I agree to the")}{" "}
              <Link href="/terms" target="_blank" className="font-medium text-brand-700 underline">
                {t("Terms of Service")}
              </Link>{" "}
              {t("and")}{" "}
              <Link href="/guidelines" target="_blank" className="font-medium text-brand-700 underline">
                {t("Community Guidelines")}
              </Link>
              {t(", and I have read the")}{" "}
              <Link href="/privacy" target="_blank" className="font-medium text-brand-700 underline">
                {t("Privacy Policy")}
              </Link>
              {t(".")}
            </>
          }
        />
        <CheckboxField name="ageConfirm" required label="I am 18 or older, or I am at least 13 and my parent or guardian agrees to me using Event Koi." />
        <CheckboxField name="digest" label="Email me occasional updates about new events and features (optional, you can turn this off any time)." />
      </div>
      <SubmitButton className="w-full" size="lg" pendingText="Creating account…">
        Create account
      </SubmitButton>
    </ActionForm>
  );
}

export function ForgotPasswordForm() {
  return (
    <ActionForm action={forgotPasswordAction} keepInline toastOnSuccess={false} className="space-y-4" resetOnSuccess>
      <TextField label="Email" name="email" type="email" autoComplete="email" required autoFocus />
      <SubmitButton className="w-full" size="lg" pendingText="Sending…">
        Send reset link
      </SubmitButton>
    </ActionForm>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  return (
    <ActionForm action={resetPasswordAction} className="space-y-4">
      <input type="hidden" name="token" value={token} />
      <PasswordField label="New password" name="password" autoComplete="new-password" required minLength={8} hint="At least 8 characters with a letter and a number." />
      <PasswordField label="Confirm new password" name="confirm" autoComplete="new-password" required />
      <SubmitButton className="w-full" size="lg" pendingText="Saving…">
        Set new password
      </SubmitButton>
    </ActionForm>
  );
}

export function AppealForm() {
  return (
    <ActionForm action={appealAction} keepInline toastOnSuccess={false} className="space-y-4" resetOnSuccess>
      <TextField label="Account email" name="email" type="email" autoComplete="email" required />
      <TextAreaField
        label="Why should we review this decision?"
        name="message"
        rows={6}
        required
        maxLength={2000}
        hint="Explain what happened and anything the moderators may have missed. Be specific and respectful."
      />
      <SubmitButton pendingText="Sending…">Submit appeal</SubmitButton>
    </ActionForm>
  );
}
