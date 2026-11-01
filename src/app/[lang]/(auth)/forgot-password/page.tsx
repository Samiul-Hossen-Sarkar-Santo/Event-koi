import type { Metadata } from "next";
import { getT } from "@/i18n/server";
import Link from "next/link";
import { ForgotPasswordForm } from "@/components/auth/auth-forms";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Reset your password"), robots: { index: false } };
}

export default async function ForgotPasswordPage() {
  const { t } = await getT();
  return (
    <>
      <h1 className="font-display text-[2.75rem] text-ink sm:text-[3.5rem]">{t("Forgot your password?")}</h1>
      <p className="mt-2 text-lg text-muted">{t("Enter your account email and we will send you a link to choose a new one.")}</p>
      <div className="mt-6">
        <ForgotPasswordForm />
      </div>
      <p className="mt-8 text-center text-muted">
        {t("Remembered it?")}{" "}
        <Link href="/login" className="font-semibold text-brand-700 hover:underline">
          {t("Back to sign in")}</Link>
      </p>
    </>
  );
}
