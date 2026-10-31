import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { CalendarDays, Eye, Heart, MousePointerClick, MessageCircleQuestion, Handshake } from "lucide-react";
import { Alert, Badge, Card, CardHeader, EmptyState, PageHeader, Skeleton, StatCard } from "@/components/ui/misc";
import { ButtonLink } from "@/components/ui/button";
import { requireOrganizer } from "@/server/auth/session";
import { organizerStats } from "@/server/services/events";
import { getCategoryMap } from "@/server/services/categories";
import { formatShortDate } from "@/lib/datetime";
import { getT } from "@/i18n/server";
import { formatNumber } from "@/lib/datetime";

export default function OrganizerHome({ searchParams }: PageProps<"/[lang]/organizer">) {
  return (
    <Suspense fallback={<Skeleton className="h-[32rem] w-full" />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/[lang]/organizer">["searchParams"] }) {
  const { t, lang } = await getT();
  await connection();
  const user = await requireOrganizer("/organizer");
  const sp = await searchParams;
  const [stats, categories] = await Promise.all([organizerStats(user.id), getCategoryMap()]);
  const tot = stats.totals;
  const maxViews = Math.max(1, ...stats.months.map((m) => m.views));
  const ctr = tot.views ? Math.round((tot.clicks / tot.views) * 1000) / 10 : 0;

  return (
    <>
      <PageHeader
        eyebrow="Organizer studio"
        title={user.organization || user.name}
        description="How your events are doing."
        actions={<ButtonLink href="/organizer/events/new">Post an event</ButtonLink>}
      />
      <div className="space-y-6">
        {sp.welcome === "1" && (
          <Alert kind="success" title="Your organizer account is ready">
            {user.emailVerified ? "Post your first event to get started." : `Confirm your email (${user.email}) first, then post your first event.`}
          </Alert>
        )}
        {!user.restrictions.canPost && <Alert kind="error">Your account is restricted from posting events. Contact us if you think this is a mistake.</Alert>}

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard label="Upcoming events" value={tot.upcoming} hint={`${tot.events} in total`} icon={<CalendarDays className="size-4" />} />
          <StatCard label="Page views" value={tot.views} icon={<Eye className="size-4" />} />
          <StatCard label="Registration clicks" value={tot.clicks} hint={tot.views ? `${ctr}% of views` : undefined} icon={<MousePointerClick className="size-4" />} />
          <StatCard label="Saves" value={tot.favorites} icon={<Heart className="size-4" />} />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Link href="/organizer/questions" className="block">
            <Card className="flex items-center justify-between p-4 hover:border-brand-300">
              <span className="flex items-center gap-2 text-sm font-medium text-slate-700">
                <MessageCircleQuestion className="size-4 text-brand-700" aria-hidden /> {t("Unanswered questions")}</span>
              <Badge tone={tot.pendingQuestions ? "brand" : "slate"}>{tot.pendingQuestions}</Badge>
            </Card>
          </Link>
          <Link href="/organizer/inquiries" className="block">
            <Card className="flex items-center justify-between p-4 hover:border-brand-300">
              <span className="flex items-center gap-2 text-sm font-medium text-slate-700">
                <Handshake className="size-4 text-brand-700" aria-hidden /> {t("New sponsor inquiries")}</span>
              <Badge tone={tot.newInquiries ? "brand" : "slate"}>{tot.newInquiries}</Badge>
            </Card>
          </Link>
        </div>

        <Card>
          <CardHeader title="Views by event month" description="From four months ago to next month, grouped by when each event takes place." />
          <div className="flex h-48 items-end gap-3 px-5 pb-4 pt-6" role="img" aria-label={t("Bar chart of page views per month")}>
            {stats.months.map((m) => (
              <div key={m.label} className="flex flex-1 flex-col items-center gap-1">
                <span className="text-xs font-medium text-slate-600">{formatNumber(m.views, lang)}</span>
                <div className="w-full rounded-t-md bg-brand-500/80" style={{ height: `${Math.max(2, (m.views / maxViews) * 120)}px` }} />
                <span className="text-xs text-slate-500">{lang === "en" ? m.label : new Intl.DateTimeFormat("bn-BD", { month: "short" }).format(m.date)}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader title="Top events" description="By page views." />
          {stats.top.length ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-2 font-medium">{t("Event")}</th>
                    <th className="px-3 py-2 font-medium">{t("Date")}</th>
                    <th className="px-3 py-2 text-right font-medium">{t("Views")}</th>
                    <th className="px-3 py-2 text-right font-medium">{t("Clicks")}</th>
                    <th className="px-5 py-2 text-right font-medium">{t("Saves")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {stats.top.map((e) => (
                    <tr key={e.id}>
                      <td className="max-w-xs truncate px-5 py-2.5">
                        <Link href={`/events/${e.slug}`} className="font-medium text-ink hover:text-brand-700">
                          {e.title}
                        </Link>
                        {e.status !== "published" && <Badge className="ml-2 capitalize">{e.status}</Badge>}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-slate-600">{formatShortDate(e.startAt, lang)}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{e.views}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{e.clicks}</td>
                      <td className="px-5 py-2.5 text-right tabular-nums">{e.favorites}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-5">
              <EmptyState title="No events yet" action={<ButtonLink href="/organizer/events/new">Post your first event</ButtonLink>}>
                Once you post events, their views and registration clicks show up here.
              </EmptyState>
            </div>
          )}
        </Card>

        {stats.byCategory.length > 0 && (
          <Card className="p-5">
            <h2 className="mb-3 text-base font-semibold text-ink">{t("Your events by category")}</h2>
            <div className="flex flex-wrap gap-2">
              {stats.byCategory.map((c) => (
                <Badge key={c.category} tone="brand">
                  {categories.get(c.category)?.name ?? c.category}: {c.count}
                </Badge>
              ))}
            </div>
          </Card>
        )}
      </div>
    </>
  );
}
