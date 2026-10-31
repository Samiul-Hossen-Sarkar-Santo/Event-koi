import type { Metadata } from "next";
import { getT } from "@/i18n/server";
import Link from "next/link";
import { AppealForm } from "@/components/auth/auth-forms";
import { Container, PageHeader } from "@/components/ui/misc";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Appeal a suspension or ban"), description: t("Ask Event Koi moderators to review a decision on your account.") };
}

export default async function AppealPage() {
  const { t } = await getT();
  return (
    <Container className="max-w-2xl py-12">
      <PageHeader title="Appeal a decision" description="If your account was suspended or banned and you think it was a mistake, tell us. A different moderator will review it." />
      <div className="rounded-2xl border border-line bg-surface p-6 shadow-xs">
        <AppealForm />
      </div>
      <div className="mt-6 space-y-2 text-sm text-slate-600">
        <p>{t("We usually reply within 5 working days. You can have one open appeal at a time.")}</p>
        <p>
          {t("Before appealing, please read our")}{" "}<Link href="/guidelines" className="text-brand-700 underline">{t("Community Guidelines")}</Link> {t("and")}{" "}
          <Link href="/terms" className="text-brand-700 underline">{t("Terms of Service")}</Link>.
        </p>
      </div>
    </Container>
  );
}
