import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { Alert, PageHeader, Skeleton } from "@/components/ui/misc";
import { EventForm } from "@/components/forms/event-form";
import { SuggestCategoryForm } from "@/components/forms/organizer-forms";
import { requireOrganizer } from "@/server/auth/session";
import { listActiveCategories } from "@/server/services/categories";

export const metadata: Metadata = { title: "Post an event" };

export default function NewEventPage() {
  return (
    <>
      <PageHeader title="Post an event" description="Fill in what you know now. You can edit everything later." />
      <Suspense fallback={<Skeleton className="h-[48rem] w-full" />}>
        <Content />
      </Suspense>
    </>
  );
}

async function Content() {
  await connection();
  const user = await requireOrganizer("/organizer/events/new");
  if (!user.emailVerified) {
    return <Alert kind="warning" title="Confirm your email first">We sent a link to {user.email}. Use the banner at the top of the page to resend it.</Alert>;
  }
  if (!user.restrictions.canPost) {
    return <Alert kind="error">Your account is restricted from posting events. Contact us if you think this is a mistake.</Alert>;
  }
  const categories = await listActiveCategories();
  return (
    <>
      <EventForm categories={categories} />
      <section id="suggest-category" className="mt-8 scroll-mt-24 rounded-xl border border-line bg-white p-5">
        <h2 className="text-base font-semibold text-ink">Suggest a new category</h2>
        <p className="mb-4 mt-0.5 text-sm text-slate-600">If none fit, suggest one. An admin reviews suggestions. Save your event under “Other” meanwhile and change it later.</p>
        <SuggestCategoryForm />
      </section>
    </>
  );
}
