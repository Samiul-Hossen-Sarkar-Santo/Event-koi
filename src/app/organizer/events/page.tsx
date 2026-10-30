import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { CalendarPlus, Eye, Heart, MousePointerClick, Pencil } from "lucide-react";
import { Alert, Badge, Card, EmptyState, PageHeader, Skeleton } from "@/components/ui/misc";
import { ButtonLink, buttonClass } from "@/components/ui/button";
import { requireOrganizer } from "@/server/auth/session";
import { listOrganizerEvents } from "@/server/services/events";
import { formatEventWhen } from "@/lib/datetime";
import type { EventCardDTO } from "@/lib/types";

export const metadata: Metadata = { title: "My events" };

export default function MyEventsPage({ searchParams }: PageProps<"/organizer/events">) {
  return (
    <>
      <PageHeader title="My events" actions={<ButtonLink href="/organizer/events/new"><CalendarPlus className="size-4" aria-hidden /> Post an event</ButtonLink>} />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/organizer/events">["searchParams"] }) {
  await connection();
  const user = await requireOrganizer("/organizer/events");
  const sp = await searchParams;
  const events = await listOrganizerEvents(user.id);
  const now = new Date();
  const groups: { title: string; items: EventCardDTO[] }[] = [
    { title: "Upcoming", items: events.filter((e) => e.status === "published" && (e.endAt ?? e.startAt) >= now).reverse() },
    { title: "Drafts", items: events.filter((e) => e.status === "draft") },
    { title: "Suspended by moderators", items: events.filter((e) => e.status === "suspended") },
    { title: "Past", items: events.filter((e) => e.status === "published" && (e.endAt ?? e.startAt) < now) },
  ];

  return (
    <div className="space-y-8">
      {sp.deleted === "1" && <Alert kind="success">Event deleted.</Alert>}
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
                {g.title} <span className="text-sm font-normal text-slate-500">({g.items.length})</span>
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
                        <p className="text-sm text-slate-600">{formatEventWhen(e.startAt, e.endAt)}</p>
                        <p className="mt-1 flex flex-wrap gap-4 text-xs text-slate-500">
                          <span className="inline-flex items-center gap-1"><Eye className="size-3.5" aria-hidden /> {e.stats.views} views</span>
                          <span className="inline-flex items-center gap-1"><MousePointerClick className="size-3.5" aria-hidden /> {e.stats.registrationClicks} clicks</span>
                          <span className="inline-flex items-center gap-1"><Heart className="size-3.5" aria-hidden /> {e.stats.favorites} saves</span>
                        </p>
                      </div>
                      <Link href={`/organizer/events/${e.id}/edit`} className={buttonClass("outline", "sm")}>
                        <Pencil className="size-3.5" aria-hidden /> Edit
                      </Link>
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
