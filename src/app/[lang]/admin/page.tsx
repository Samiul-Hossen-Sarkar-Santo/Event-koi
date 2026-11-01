import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { CalendarDays, Flag, Scale, Tags, Users, Inbox } from "lucide-react";
import { Card, CardHeader, PageHeader, Skeleton, StatCard } from "@/components/ui/misc";
import { requireAdmin } from "@/server/auth/session";
import { adminOverview } from "@/server/services/admin";
import { siteKpis } from "@/server/services/site-stats";
import { TRAFFIC_SOURCE_LABELS } from "@/lib/constants";
import { formatShortDate } from "@/lib/datetime";
import { relativeTime } from "@/lib/datetime";
import { getT } from "@/i18n/server";
import { formatNumber } from "@/lib/datetime";
import { msg } from "@/i18n/translate";

export default function AdminHome() {
  return (
    <>
      <PageHeader eyebrow="Admin" title="Overview" description="Moderation queue and platform health." />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Content />
      </Suspense>
    </>
  );
}

async function Content() {
  const { t, lang } = await getT();
  await connection();
  await requireAdmin("/admin");
  const [o, k] = await Promise.all([adminOverview(), siteKpis()]);
  const now = new Date();
  const queue = [
    { href: "/admin/reports", label: msg("Open reports"), n: o.openReports, icon: Flag },
    { href: "/admin/appeals", label: msg("Pending appeals"), n: o.pendingAppeals, icon: Scale },
    { href: "/admin/categories", label: msg("Category suggestions"), n: o.pendingCategories, icon: Tags },
    { href: "/admin/requests", label: msg("Removal and deletion requests"), n: o.pendingRequests, icon: Inbox },
  ];
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {queue.map((q) => (
          <Link key={q.href} href={q.href}>
            <Card className={`press flex items-center justify-between p-4 ${q.n ? "bg-gold text-gold-ink" : ""}`}>
              <span className="flex items-center gap-2 text-sm font-semibold">
                <q.icon className="size-4" aria-hidden /> {t(q.label)}
              </span>
              <span className="tabular font-display text-[2rem]">{formatNumber(q.n, lang)}</span>
            </Card>
          </Link>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Users" value={o.users} hint={`${o.newUsers} new this week`} icon={<Users className="size-4" />} />
        <StatCard label="Organizers" value={o.organizers} icon={<Users className="size-4" />} />
        <StatCard label="Events" value={o.events} hint={`${o.upcoming} upcoming`} icon={<CalendarDays className="size-4" />} />
        <StatCard label="Suspended events" value={o.suspended} icon={<Flag className="size-4" />} />
      </div>
      <SiteTraffic k={k} />
      <Card>
        <CardHeader title="Recent admin activity" action={<Link href="/admin/audit" className="text-sm font-medium text-brand-700 hover:underline">{t("Full log")}</Link>} />
        {o.recentLogs.length ? (
          <ul className="divide-y divide-line">
            {o.recentLogs.map((l) => (
              <li key={l.id} className="flex flex-wrap items-baseline justify-between gap-2 px-5 py-3 text-sm">
                <span className="text-slate-700">
                  <span className="font-medium text-ink">{l.actor ? `@${l.actor.username}` : t("System")}</span> {l.summary}
                </span>
                <span className="text-xs text-slate-400">{relativeTime(l.createdAt, now, lang)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-5 py-6 text-sm text-slate-500">{t("Nothing yet.")}</p>
        )}
      </Card>
    </div>
  );
}

/** Admin-only traffic and engagement. Nobody else can open /admin. */
async function SiteTraffic({ k }: { k: Awaited<ReturnType<typeof siteKpis>> }) {
  const { t, lang } = await getT();
  const n = (x: number) => formatNumber(x, lang);
  const max = Math.max(1, ...k.daily.map((d) => d.visits));
  const change = k.visits.prev7 ? Math.round(((k.visits.last7 - k.visits.prev7) / k.visits.prev7) * 100) : null;
  const tiles = [
    { label: msg("Total visits"), value: n(k.visits.allTime), hint: k.visits.since ? t("Since {date}", { date: formatShortDate(k.visits.since, lang) }) : t("Counting starts with the next visit") },
    { label: msg("Visits today"), value: n(k.visits.today), hint: t("{count} people · yesterday {yesterday}", { count: n(k.visits.todayVisitors), yesterday: n(k.visits.yesterday) }) },
    {
      label: msg("Last 7 days"),
      value: n(k.visits.last7),
      hint: change === null ? t("No earlier week to compare") : t(change >= 0 ? "{pct}% more than the week before" : "{pct}% less than the week before", { pct: n(Math.abs(change)) }),
    },
    { label: msg("Last 30 days"), value: n(k.visits.last30), hint: t("{count} visitor-days", { count: n(k.visits.visitorDays30) }) },
  ];
  const engagement = [
    { label: msg("Event page views"), value: n(k.engagement.eventViews) },
    { label: msg("Register clicks"), value: n(k.engagement.registerClicks), hint: t("{pct}% of event views", { pct: n(k.engagement.clickRate) }) },
    { label: msg("Saves"), value: n(k.engagement.saves) },
    { label: msg("Questions asked"), value: n(k.engagement.questions), hint: t("{pct}% answered", { pct: n(k.engagement.answerRate) }) },
    { label: msg("Sponsor inquiries"), value: n(k.engagement.inquiries) },
    { label: msg("New accounts this week"), value: n(k.engagement.signups7d) },
  ];
  const sourceMax = Math.max(1, ...k.sources.map((s) => s.views));
  return (
    <section className="space-y-4" aria-labelledby="traffic-title">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 id="traffic-title" className="font-display text-[2.25rem] text-ink">
          {t("Site traffic")}
        </h2>
        <p className="text-sm text-muted">{t("Only admins see this. Your own visits as an admin are not counted.")}</p>
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {tiles.map((x) => (
          <StatCard key={x.label} label={x.label} value={x.value} hint={x.hint} />
        ))}
      </div>
      <Card>
        <CardHeader title="Visits per day" description="Last 30 days, Bangladesh time. A visit is one browser session." />
        <div className="px-5 pb-5 pt-4 sm:px-6">
          <ol className="flex h-40 items-end gap-[3px]" aria-label={t("Visits per day")}>
            {k.daily.map((d) => (
              <li key={d.day} className="group relative flex h-full flex-1 items-end" title={`${formatShortDate(d.day, lang)}: ${n(d.visits)}`}>
                <span className="block w-full rounded-t-[3px] bg-night transition-colors group-hover:bg-brand-500" style={{ height: `${Math.max(d.visits ? 4 : 1, (d.visits / max) * 100)}%` }} />
                <span className="sr-only">
                  {formatShortDate(d.day, lang)}: {n(d.visits)}
                </span>
              </li>
            ))}
          </ol>
          <div className="mt-2 flex justify-between text-xs text-muted">
            <span>{formatShortDate(k.daily[0].day, lang)}</span>
            <span>{t("Today")}</span>
          </div>
        </div>
      </Card>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Engagement" description="All time, across every event." />
          <dl className="divide-y divide-line">
            {engagement.map((x) => (
              <div key={x.label} className="flex items-baseline justify-between gap-4 px-5 py-3 sm:px-6">
                <dt className="text-ink">
                  {t(x.label)}
                  {x.hint && <span className="ml-2 text-sm text-muted">{x.hint}</span>}
                </dt>
                <dd className="tabular font-semibold text-ink">{x.value}</dd>
              </div>
            ))}
          </dl>
        </Card>
        <Card>
          <CardHeader title="Where event visitors come from" description="First visits to event pages, all events." />
          <ul className="space-y-3 px-5 py-4 sm:px-6">
            {k.sources.map((s) => (
              <li key={s.source}>
                <div className="flex justify-between text-sm">
                  <span className="text-ink">{t(TRAFFIC_SOURCE_LABELS[s.source])}</span>
                  <span className="tabular font-semibold text-ink">{n(s.views)}</span>
                </div>
                <div className="mt-1 h-2 rounded-full bg-sunk">
                  <div className="h-2 rounded-full bg-night" style={{ width: `${(s.views / sourceMax) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>
      {k.top.length > 0 && (
        <Card>
          <CardHeader title="Most viewed events" />
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-muted">
                <th className="px-5 py-2 font-medium sm:px-6">{t("Event")}</th>
                <th className="px-3 py-2 text-right font-medium">{t("Views")}</th>
                <th className="px-5 py-2 text-right font-medium sm:px-6">{t("Register clicks")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {k.top.map((e) => (
                <tr key={e.id}>
                  <td className="px-5 py-2.5 sm:px-6">
                    <Link href={`/events/${e.slug}`} className="font-medium text-ink hover:text-brand-700">
                      {e.title}
                    </Link>
                  </td>
                  <td className="tabular px-3 py-2.5 text-right text-ink">{n(e.views)}</td>
                  <td className="tabular px-5 py-2.5 text-right text-ink sm:px-6">{n(e.clicks)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </section>
  );
}
