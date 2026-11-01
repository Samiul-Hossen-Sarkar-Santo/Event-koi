import type { Metadata } from "next";
import { getT } from "@/i18n/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SignupForm } from "@/components/auth/auth-forms";
import { Skeleton } from "@/components/ui/misc";
import { getCurrentUser } from "@/server/auth/session";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Create an account"), robots: { index: false } };
}

export default async function SignupPage({ searchParams }: PageProps<"/[lang]/signup">) {
  const { t } = await getT();
  return (
    <>
      <h1 className="font-display text-[2.75rem] text-ink sm:text-[3.5rem]">{t("Create your account")}</h1>
      <p className="mt-2 text-lg text-muted">{t("Free for students and organizers.")}</p>
      <div className="mt-6">
        <Suspense fallback={<Skeleton className="h-96 w-full" />}>
          <Content searchParams={searchParams} />
        </Suspense>
      </div>
      <p className="mt-8 text-center text-muted">
        {t("Already have an account?")}{" "}
        <Link href="/login" className="font-semibold text-brand-700 hover:underline">
          {t("Sign in")}</Link>
      </p>
    </>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/[lang]/signup">["searchParams"] }) {
  const [sp, user] = await Promise.all([searchParams, getCurrentUser()]);
  if (user) redirect("/dashboard");
  return <SignupForm initialRole={sp.role === "organizer" ? "organizer" : "user"} />;
}
