import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { CalendarDays, Flag, Scale, Tags, Users, Inbox } from "lucide-react";
import { Card, CardHeader, PageHeader, Skeleton, StatCard } from "@/components/ui/misc";
import { requireAdmin } from "@/server/auth/session";
import { adminOverview } from "@/server/services/admin";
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
  const o = await adminOverview();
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
            <Card className={`flex items-center justify-between p-4 hover:border-brand-300 ${q.n ? "border-brand-300 bg-brand-50/50" : ""}`}>
              <span className="flex items-center gap-2 text-sm font-medium text-slate-700">
                <q.icon className="size-4 text-brand-700" aria-hidden /> {t(q.label)}
              </span>
              <span className="text-xl font-bold text-ink">{formatNumber(q.n, lang)}</span>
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
