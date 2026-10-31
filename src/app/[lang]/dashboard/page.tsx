import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { ArrowRight, Heart, Sparkles } from "lucide-react";
import { Alert, Card, CardHeader, EmptyState, PageHeader, Skeleton } from "@/components/ui/misc";
import { ButtonLink } from "@/components/ui/button";
import { EventGrid } from "@/components/events/event-card";
import { requireUser } from "@/server/auth/session";
import { listFavorites } from "@/server/services/engagement";
import { listNotifications } from "@/server/services/account";
import { listActiveCategories } from "@/server/services/categories";
import { relativeTime } from "@/lib/datetime";
import { getT } from "@/i18n/server";
import { notificationBody } from "@/lib/notification-text";

export default function DashboardPage({ searchParams }: PageProps<"/[lang]/dashboard">) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <Overview searchParams={searchParams} />
    </Suspense>
  );
}

async function Overview({ searchParams }: { searchParams: PageProps<"/[lang]/dashboard">["searchParams"] }) {
  const { t, lang } = await getT();
  await connection();
  const user = await requireUser("/dashboard");
  const sp = await searchParams;
  const now = new Date();
  const [favorites, notifications, categories] = await Promise.all([listFavorites(user.id), listNotifications(user.id, 5), listActiveCategories()]);
  const upcomingSaved = favorites.filter((e) => (e.endAt ?? e.startAt) >= now).slice(0, 3);
  const map = new Map(categories.map((c) => [c.slug, c]));

  return (
    <>
      <PageHeader eyebrow="Dashboard" title={t("Hi, {name}!", { name: user.name.split(" ")[0] })} description="Your saved events and latest updates." actions={<ButtonLink href="/events">Find events</ButtonLink>} />
      <div className="space-y-6">
        {sp.welcome === "1" && (
          <Alert kind="success" title="Welcome to Event Koi!">
            {t("We sent a confirmation link to")}{" "}{user.email}{t(". Confirm it so you can ask organizers questions.")}</Alert>
        )}
        {sp.denied === "1" && <Alert kind="warning">You do not have access to that page.</Alert>}

        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-ink">{t("Upcoming saved events")}</h2>
            {favorites.length > 0 && (
              <Link href="/dashboard/saved" className="text-sm font-medium text-brand-700 hover:underline">
                {t("View all ({count})", { count: favorites.length })}
              </Link>
            )}
          </div>
          {upcomingSaved.length ? (
            <EventGrid events={upcomingSaved} categories={map} now={now} />
          ) : (
            <EmptyState icon={<Heart className="size-8" />} title="Nothing saved yet" action={<ButtonLink href="/events" variant="outline">Browse events</ButtonLink>}>
              Tap Save on any event to keep track of deadlines here.
            </EmptyState>
          )}
        </section>

        <Card>
          <CardHeader
            title="Latest notifications"
            action={
              <Link href="/dashboard/notifications" className="text-sm font-medium text-brand-700 hover:underline">
                {t("See all")}</Link>
            }
          />
          {notifications.length ? (
            <ul className="divide-y divide-line">
              {notifications.map((n) => (
                <li key={n.id} className="flex items-start gap-3 px-5 py-3">
                  <span className={`mt-1.5 size-2 shrink-0 rounded-full ${n.readAt ? "bg-transparent" : "bg-brand-600"}`} aria-hidden />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-ink">{n.link ? <Link href={n.link} className="hover:underline">{t(n.title)}</Link> : t(n.title)}</p>
                    <p className="line-clamp-2 text-sm text-slate-600">{notificationBody(t, n.body)}</p>
                    <p className="mt-0.5 text-xs text-slate-400">{relativeTime(n.createdAt, now, lang)}</p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-5 py-6 text-sm text-slate-500">{t("No notifications yet.")}</p>
          )}
        </Card>

        {user.role === "user" && (
          <Card className="flex flex-wrap items-center justify-between gap-4 bg-gradient-to-r from-brand-50 to-surface p-5">
            <div className="flex items-start gap-3">
              <Sparkles className="mt-0.5 size-5 text-brand-700" aria-hidden />
              <div>
                <p className="font-semibold text-ink">{t("Running a club or organizing events?")}</p>
                <p className="text-sm text-slate-600">{t("Switch to an organizer account to post events for free.")}</p>
              </div>
            </div>
            <ButtonLink href="/dashboard/settings#organizer" variant="outline">
              {t("Become an organizer")}{" "}<ArrowRight className="size-4" aria-hidden />
            </ButtonLink>
          </Card>
        )}
      </div>
    </>
  );
}
