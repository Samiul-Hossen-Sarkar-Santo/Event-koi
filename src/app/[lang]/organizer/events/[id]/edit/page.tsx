import type { Metadata } from "next";
import { getT } from "@/i18n/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { Alert, PageHeader, Skeleton } from "@/components/ui/misc";
import { EventForm } from "@/components/forms/event-form";
import { RemovalRequestForm, SuggestCategoryForm } from "@/components/forms/organizer-forms";
import { requireOrganizer } from "@/server/auth/session";
import { getEventForEdit } from "@/server/services/events";
import { listActiveCategories } from "@/server/services/categories";
import { AppError } from "@/server/errors";
import { ButtonLink } from "@/components/ui/button";
import { Users } from "lucide-react";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Edit event") };
}

export default function EditEventPage({ params }: PageProps<"/[lang]/organizer/events/[id]/edit">) {
  return (
    <Suspense fallback={<Skeleton className="h-[48rem] w-full" />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const [{ id }, user, { t }] = await Promise.all([params, requireOrganizer(), getT()]);
  let event;
  try {
    event = await getEventForEdit(id, user);
  } catch (err) {
    if (err instanceof AppError) notFound();
    throw err;
  }
  const myRole = (event as typeof event & { myRole?: string }).myRole;
  const categories = await listActiveCategories();
  // Keep the current category selectable even if it was deactivated since.
  if (!categories.some((c) => c.slug === event.category)) {
    categories.push({ id: "", slug: event.category, name: `${event.category} (${t("inactive")})`, description: "", icon: "calendar", color: "#6b7280", sortOrder: 999, status: "approved", isActive: false });
  }
  return (
    <>
      <PageHeader
        title={t("Edit event")}
        actions={
          <ButtonLink href={`/organizer/events/${event.id}/team`} variant="outline">
            <Users className="size-4" aria-hidden /> {t("Team")}
          </ButtonLink>
        }
        description={
          <Link href={`/events/${event.slug}`} className="text-brand-700 hover:underline">
            {t("View event page")}
          </Link>
        }
      />
      {event.status === "suspended" && (
        <Alert kind="error" title={t("Suspended by moderators")} className="mb-6">
          {event.moderationReason ? `${t("Reason: {reason}.", { reason: event.moderationReason })} ` : ""}
          {t("Fix the problem, save, then contact us to request a review.")}
        </Alert>
      )}
      <EventForm categories={categories} event={event} />
      <section id="suggest-category" className="mt-8 scroll-mt-24 rounded-card bg-surface p-5">
        <h2 className="text-base font-semibold text-ink">{t("Suggest a new category")}</h2>
        <p className="mb-4 mt-0.5 text-sm text-muted">{t("An admin reviews suggestions.")}</p>
        <SuggestCategoryForm />
      </section>
      {myRole === "owner" && (
      <div className="mt-8">
        <RemovalRequestForm
          id={event.id}
          title={event.title}
          status={event.status}
          publishedAt={event.publishedAt ? event.publishedAt.toISOString() : null}
          request={event.removalRequest ? { ...event.removalRequest, at: event.removalRequest.at.toISOString() } : null}
        />
      </div>
      )}
    </>
  );
}
