import type { Metadata } from "next";
import { getT } from "@/i18n/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/auth-forms";
import { Alert, Skeleton } from "@/components/ui/misc";
import { getCurrentUser } from "@/server/auth/session";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Sign in"), robots: { index: false } };
}

export default async function LoginPage({ searchParams }: PageProps<"/[lang]/login">) {
  const { t } = await getT();
  return (
    <>
      <h1 className="font-display text-[2.75rem] text-ink sm:text-[3.5rem]">{t("Welcome back")}</h1>
      <p className="mt-2 text-lg text-muted">{t("Sign in to save events, ask organizers questions and manage your events.")}</p>
      <div className="mt-6">
        <Suspense fallback={<Skeleton className="h-64 w-full" />}>
          <Content searchParams={searchParams} />
        </Suspense>
      </div>
      <p className="mt-8 text-center text-muted">
        {t("New to Event Koi?")}{" "}
        <Link href="/signup" className="font-semibold text-brand-700 hover:underline">
          {t("Create an account")}</Link>
      </p>
    </>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/[lang]/login">["searchParams"] }) {
  const [sp, user] = await Promise.all([searchParams, getCurrentUser()]);
  const next = typeof sp.next === "string" && sp.next.startsWith("/") && !sp.next.startsWith("//") ? sp.next : undefined;
  if (user) redirect(next ?? "/dashboard");
  return (
    <div className="space-y-4">
      {sp.reset === "1" && <Alert kind="success">Your password was changed. Sign in with your new password.</Alert>}
      {sp.verified === "1" && <Alert kind="success">Email confirmed. Please sign in.</Alert>}
      {next && !sp.reset && <Alert kind="info">Please sign in to continue.</Alert>}
      <LoginForm next={next} />
    </div>
  );
}
