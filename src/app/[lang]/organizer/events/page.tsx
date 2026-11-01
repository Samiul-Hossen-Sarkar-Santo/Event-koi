import type { Metadata } from "next";
import { getT } from "@/i18n/server";
import { formatNumber } from "@/lib/datetime";
import { msg } from "@/i18n/translate";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { BarChart3, CalendarPlus, Eye, Heart, MousePointerClick, Pencil, Users } from "lucide-react";
import { Alert, Badge, Card, EmptyState, PageHeader, Skeleton } from "@/components/ui/misc";
import { ButtonLink, buttonClass } from "@/components/ui/button";
import { requireOrganizer } from "@/server/auth/session";
import { listOrganizerEvents } from "@/server/services/events";
import { can, EVENT_ROLE_LABELS } from "@/lib/event-team";
import { formatEventWhen } from "@/lib/datetime";
import type { OrganizerEventDTO } from "@/lib/types";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("My events") };
}

export default async function MyEventsPage({ searchParams }: PageProps<"/[lang]/organizer/events">) {
  const { t } = await getT();
  return (
    <>
      <PageHeader title="My events" actions={<ButtonLink href="/organizer/events/new"><CalendarPlus className="size-4" aria-hidden /> {t("Post an event")}</ButtonLink>} />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/[lang]/organizer/events">["searchParams"] }) {
  const { t, lang } = await getT();
  await connection();
  const user = await requireOrganizer("/organizer/events");
  const sp = await searchParams;
  const events = await listOrganizerEvents(user.id);
  const now = new Date();
  const groups: { title: string; items: OrganizerEventDTO[] }[] = [
    { title: msg("Upcoming"), items: events.filter((e) => e.status === "published" && (e.endAt ?? e.startAt) >= now).reverse() },
    { title: msg("Drafts"), items: events.filter((e) => e.status === "draft") },
    { title: msg("Suspended by moderators"), items: events.filter((e) => e.status === "suspended") },
    { title: msg("Past"), items: events.filter((e) => e.status === "published" && (e.endAt ?? e.startAt) < now) },
  ];

  return (
    <div className="space-y-8">
      {sp.saved === "draft" && <Alert kind="success">Saved as a draft. Only you can see it until you publish.</Alert>}
      {sp.saved === "1" && <Alert kind="success">Changes saved.</Alert>}
      {events.length === 0 ? (
        <EmptyState icon={<CalendarPlus className="size-8" />} title="You have not posted any events yet" action={<ButtonLink href="/organizer/events/new">Post your first event</ButtonLink>}>
          It takes about five minutes. You can save a draft and finish later.
        </EmptyState>
      ) : (
        groups
          .filter((g) => g.items.length)
          .map((g) => (
            <section key={g.title}>
              <h2 className="mb-3 text-lg font-semibold text-ink">
                {t(g.title)} <span className="text-sm font-normal text-slate-500">({formatNumber(g.items.length, lang)})</span>
              </h2>
              <Card>
                <ul className="divide-y divide-line">
                  {g.items.map((e) => (
                    <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                      <div className="min-w-0">
                        <Link href={`/events/${e.slug}`} className="font-semibold text-ink hover:text-brand-700">
                          {e.title}
                        </Link>
                        {e.status !== "published" && (
                          <Badge tone={e.status === "suspended" ? "red" : "amber"} className="ml-2 capitalize">
                            {e.status}
                          </Badge>
                        )}
                        {e.myRole !== "owner" && (
                          <Badge tone="violet" className="ml-2">
                            {t(EVENT_ROLE_LABELS[e.myRole])}
                          </Badge>
                        )}
                        {e.removalRequest && (
                          <Badge tone="red" className="ml-2">
                            {e.removalRequest.kind === "delete" ? "Deletion requested" : "Unpublishing requested"}
                          </Badge>
                        )}
                        <p className="text-sm text-slate-600">{formatEventWhen(e.startAt, e.endAt, lang)}</p>
                        <p className="mt-1 flex flex-wrap gap-4 text-sm text-muted">
                          <span className="inline-flex items-center gap-1"><Eye className="size-3.5" aria-hidden /> {t(e.stats.views === 1 ? "{count} view" : "{count} views", { count: formatNumber(e.stats.views, lang) })}</span>
                          <span className="inline-flex items-center gap-1"><MousePointerClick className="size-3.5" aria-hidden /> {t(e.registrationClicks === 1 ? "{count} register click" : "{count} register clicks", { count: formatNumber(e.registrationClicks, lang) })}</span>
                          <span className="inline-flex items-center gap-1"><Heart className="size-3.5" aria-hidden /> {t(e.stats.favorites === 1 ? "{count} save" : "{count} saves", { count: formatNumber(e.stats.favorites, lang) })}</span>
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Link href={`/organizer/events/${e.id}/stats`} className={buttonClass("ghost", "sm")}>
                          <BarChart3 className="size-3.5" aria-hidden /> {t("Stats")}
                        </Link>
                        <Link href={`/organizer/events/${e.id}/team`} className={buttonClass("ghost", "sm")}>
                          <Users className="size-3.5" aria-hidden /> {t("Team")}
                        </Link>
                        {can(e.myRole, "edit") && (
                          <Link href={`/organizer/events/${e.id}/edit`} className={buttonClass("outline", "sm")}>
                            <Pencil className="size-3.5" aria-hidden /> {t("Edit")}
                          </Link>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </Card>
            </section>
          ))
      )}
    </div>
  );
}
