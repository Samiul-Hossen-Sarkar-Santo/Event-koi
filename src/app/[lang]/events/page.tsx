import type { Metadata } from "next";
import { getT } from "@/i18n/server";
import { formatNumber } from "@/lib/datetime";
import { Suspense } from "react";
import { connection } from "next/server";
import { CalendarX } from "lucide-react";
import { Container, EmptyState, PageHeader, Skeleton } from "@/components/ui/misc";
import { Pagination } from "@/components/ui/pagination";
import { EventGrid, EventGridSkeleton } from "@/components/events/event-card";
import { EventFilters } from "@/components/events/filters";
import { ButtonLink } from "@/components/ui/button";
import { browseSchema } from "@/server/validation";
import { browseEvents } from "@/server/services/events";
import { listActiveCategories } from "@/server/services/categories";
import { WHEN_LABELS } from "@/lib/constants";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return {
  title: t("Browse events"),
  description: t("Search upcoming hackathons, programming contests, business competitions, quizzes, olympiads, science fairs and more in Bangladesh."),
  alternates: { canonical: "/events" },
};
}

export default function EventsPage({ searchParams }: PageProps<"/[lang]/events">) {
  return (
    <Container className="py-12 sm:py-16">
      <PageHeader title="Browse events" description="Competitions, workshops and fests from clubs and organizers all over Bangladesh." />
      <Suspense fallback={<BrowseSkeleton />}>
        <Browse searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}

function BrowseSkeleton() {
  return (
    <>
      <Skeleton className="h-40 w-full rounded-card" />
      <div className="mt-8">
        <EventGridSkeleton />
      </div>
    </>
  );
}

async function Browse({ searchParams }: { searchParams: PageProps<"/[lang]/events">["searchParams"] }) {
  await connection();
  const [raw, { t, lang }] = await Promise.all([searchParams, getT()]);
  const flat = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]).filter(([, v]) => v !== "" && v !== undefined));
  const input = browseSchema.parse(flat);
  const [result, categories] = await Promise.all([browseEvents(input), listActiveCategories()]);
  const map = new Map(categories.map((c) => [c.slug, c]));
  const catName = input.category ? map.get(input.category)?.name : undefined;
  const params = { q: input.q, category: input.category, mode: input.mode, when: input.when, sort: input.sort, open: input.open };

  return (
    <>
      <EventFilters input={input} categories={categories} />
      <p className="mb-5 mt-10 font-semibold text-muted" aria-live="polite">
        {t(result.total === 1 ? "{count} event" : "{count} events", { count: formatNumber(result.total, lang) })}
        {catName ? ` ${t("in {category}", { category: t(catName) })}` : ""}
        {input.q ? ` ${t("matching “{query}”", { query: input.q })}` : ""}
        {input.when && input.when !== "upcoming" ? ` · ${t(WHEN_LABELS[input.when])}` : ""}
      </p>
      {result.items.length ? (
        <>
          <EventGrid events={result.items} categories={map} now={new Date()} />
          <Pagination page={result.page} totalPages={result.totalPages} basePath="/events" params={params} />
        </>
      ) : (
        <EmptyState icon={<CalendarX className="size-10" />} title="No events match your search" action={<ButtonLink href="/events" variant="outline">Clear filters</ButtonLink>}>
          Try a different keyword or category, or include past events.
        </EmptyState>
      )}
    </>
  );
}
