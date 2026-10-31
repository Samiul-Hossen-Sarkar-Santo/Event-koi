import type { Metadata } from "next";
import { getT } from "@/i18n/server";
import { Suspense } from "react";
import { connection } from "next/server";
import { Alert, PageHeader, Skeleton } from "@/components/ui/misc";
import { NewEventWithImport } from "@/components/forms/event-import";
import { SuggestCategoryForm } from "@/components/forms/organizer-forms";
import { requireOrganizer } from "@/server/auth/session";
import { listActiveCategories } from "@/server/services/categories";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Post an event") };
}

export default async function NewEventPage() {
  const { t } = await getT();
  return (
    <>
      <PageHeader title={t("Post an event")} description={t("Fill in what you know now. You can edit everything later.")} />
      <Suspense fallback={<Skeleton className="h-[48rem] w-full" />}>
        <Content />
      </Suspense>
    </>
  );
}

async function Content() {
  await connection();
  const [user, { t }] = await Promise.all([requireOrganizer("/organizer/events/new"), getT()]);
  if (!user.emailVerified) {
    return <Alert kind="warning" title={t("Confirm your email first")}>{t("We sent a link to {email}. Use the banner at the top of the page to resend it.", { email: user.email })}</Alert>;
  }
  if (!user.restrictions.canPost) {
    return <Alert kind="error">{t("Your account is restricted from posting events. Contact us if you think this is a mistake.")}</Alert>;
  }
  const categories = await listActiveCategories();
  return (
    <>
      <NewEventWithImport categories={categories} />
      <section id="suggest-category" className="mt-8 scroll-mt-24 rounded-xl border border-line bg-surface p-5">
        <h2 className="text-base font-semibold text-ink">{t("Suggest a new category")}</h2>
        <p className="mb-4 mt-0.5 text-sm text-slate-600">{t("If none fit, suggest one. An admin reviews suggestions. Save your event under “Other” meanwhile and change it later.")}</p>
        <SuggestCategoryForm />
      </section>
    </>
  );
}
