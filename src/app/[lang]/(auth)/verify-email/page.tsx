import type { Metadata } from "next";
import { getT } from "@/i18n/server";
import { Suspense } from "react";
import { connection } from "next/server";
import { CheckCircle2, XCircle } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/misc";
import { verifyEmailToken } from "@/server/services/auth";
import { getCurrentUser } from "@/server/auth/session";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Confirm your email"), robots: { index: false }, referrer: "no-referrer" };
}

export default function VerifyEmailPage({ searchParams }: PageProps<"/[lang]/verify-email">) {
  return (
    <Suspense fallback={<Skeleton className="h-40 w-full" />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/[lang]/verify-email">["searchParams"] }) {
  const { t } = await getT();
  await connection();
  const sp = await searchParams;
  const token = typeof sp.token === "string" && sp.token.length < 100 ? sp.token : "";
  const ok = token ? await verifyEmailToken(token) : false;
  const user = await getCurrentUser();
  if (ok) {
    return (
      <div className="text-center">
        <CheckCircle2 className="mx-auto size-12 text-emerald-600" aria-hidden />
        <h1 className="font-display mt-4 text-[2.75rem] text-ink">{t("Email confirmed")}</h1>
        <p className="mt-2 text-sm text-slate-600">{t("Thanks! Your account is fully set up.")}</p>
        <ButtonLink href={user ? (user.role === "user" ? "/dashboard" : "/organizer") : "/login?verified=1"} className="mt-6">
          {user ? "Continue" : "Sign in"}
        </ButtonLink>
      </div>
    );
  }
  return (
    <div className="text-center">
      <XCircle className="mx-auto size-12 text-red-600" aria-hidden />
      <h1 className="font-display mt-4 text-[2.75rem] text-ink">{t("This link did not work")}</h1>
      <p className="mt-2 text-sm text-slate-600">{t("It may have expired or already been used.")}{" "}{user ? t("Use the banner at the top of the page to get a new link.") : t("Sign in to request a new link.")}</p>
      <ButtonLink href={user ? "/dashboard" : "/login"} variant="outline" className="mt-6">
        {user ? "Go to dashboard" : "Sign in"}
      </ButtonLink>
    </div>
  );
}
