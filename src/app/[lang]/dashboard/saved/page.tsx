import type { Metadata } from "next";
import { getT } from "@/i18n/server";
import { Suspense } from "react";
import { connection } from "next/server";
import { Heart } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/ui/misc";
import { ButtonLink } from "@/components/ui/button";
import { EventGrid, EventGridSkeleton } from "@/components/events/event-card";
import { requireUser } from "@/server/auth/session";
import { listFavorites } from "@/server/services/engagement";
import { listActiveCategories } from "@/server/services/categories";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Saved events") };
}

export default function SavedPage() {
  return (
    <>
      <PageHeader title="Saved events" description="Events you saved, newest first." />
      <Suspense fallback={<EventGridSkeleton count={3} />}>
        <Saved />
      </Suspense>
    </>
  );
}

async function Saved() {
  const { t } = await getT();
  await connection();
  const user = await requireUser("/dashboard/saved");
  const [events, categories] = await Promise.all([listFavorites(user.id), listActiveCategories()]);
  const now = new Date();
  if (!events.length) {
    return (
      <EmptyState icon={<Heart className="size-8" />} title="No saved events" action={<ButtonLink href="/events">Browse events</ButtonLink>}>
        Save events to keep their dates and deadlines in one place.
      </EmptyState>
    );
  }
  const upcoming = events.filter((e) => (e.endAt ?? e.startAt) >= now);
  const past = events.filter((e) => (e.endAt ?? e.startAt) < now);
  const map = new Map(categories.map((c) => [c.slug, c]));
  return (
    <div className="space-y-10">
      {upcoming.length > 0 && <EventGrid events={upcoming} categories={map} now={now} />}
      {past.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-semibold text-ink">{t("Past")}</h2>
          <EventGrid events={past} categories={map} now={now} />
        </section>
      )}
    </div>
  );
}
