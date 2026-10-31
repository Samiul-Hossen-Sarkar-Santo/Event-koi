import type { Metadata } from "next";
import { getT } from "@/i18n/server";
import Link from "next/link";
import { Suspense } from "react";
import { ResetPasswordForm } from "@/components/auth/auth-forms";
import { Alert, Skeleton } from "@/components/ui/misc";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Choose a new password"), robots: { index: false }, referrer: "no-referrer" };
}

export default async function ResetPasswordPage({ searchParams }: PageProps<"/[lang]/reset-password">) {
  const { t } = await getT();
  return (
    <>
      <h1 className="text-2xl font-bold text-ink">{t("Choose a new password")}</h1>
      <p className="mt-1 text-sm text-slate-600">{t("After this, you will be signed out of all devices.")}</p>
      <div className="mt-6">
        <Suspense fallback={<Skeleton className="h-48 w-full" />}>
          <Content searchParams={searchParams} />
        </Suspense>
      </div>
    </>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/[lang]/reset-password">["searchParams"] }) {
  const { t } = await getT();
  const sp = await searchParams;
  const token = typeof sp.token === "string" ? sp.token : "";
  if (!token) {
    return (
      <Alert kind="error" title="This link is incomplete">
        {t("Open the link from your email again, or")}{" "}
        <Link href="/forgot-password" className="underline">
          {t("request a new one")}</Link>
        .
      </Alert>
    );
  }
  return <ResetPasswordForm token={token} />;
}
