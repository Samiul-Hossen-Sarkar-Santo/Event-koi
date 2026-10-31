import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { Eye, Heart, MousePointerClick } from "lucide-react";
import { getT } from "@/i18n/server";
import { Card, CardHeader, PageHeader, Skeleton, StatCard } from "@/components/ui/misc";
import { requireOrganizer } from "@/server/auth/session";
import { getEventAnalytics } from "@/server/services/events";
import { formatNumber } from "@/lib/datetime";
import { TRAFFIC_SOURCE_LABELS } from "@/lib/constants";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Event stats") };
}

export default function EventStatsPage({ params }: PageProps<"/[lang]/organizer/events/[id]/stats">) {
  return (
    <Suspense fallback={<Skeleton className="h-[40rem] w-full" />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const [{ id }, user, { t, lang }] = await Promise.all([params, requireOrganizer(), getT()]);
  const a = await getEventAnalytics(id, user.id);
  if (!a) notFound();
  const max = Math.max(1, ...a.daily.map((d) => d.views));
  const totalSourced = a.sources.reduce((n, s) => n + s.views, 0);
  const dayLabel = (day: string) => new Intl.DateTimeFormat(lang === "bn" ? "bn-BD" : "en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`));
  const ctr = a.totals.views ? Math.round((a.totals.registrationClicks / a.totals.views) * 1000) / 10 : 0;
  return (
    <>
      <PageHeader
        eyebrow="Event stats"
        title={a.title}
        description={
          <>
            {t("Only you can see these numbers. Each person is counted once.")}{" "}
            <Link href={`/events/${a.slug}`} className="text-brand-700 hover:underline">
              {t("View event page")}
            </Link>
          </>
        }
      />
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Views" value={a.totals.views} icon={<Eye className="size-4" />} />
          <StatCard label="Register clicks" value={a.totals.registrationClicks} hint={a.totals.views ? t("{ctr}% of viewers clicked Register", { ctr: formatNumber(ctr, lang) }) : undefined} icon={<MousePointerClick className="size-4" />} />
          <StatCard label="Saves" value={a.totals.favorites} icon={<Heart className="size-4" />} />
        </div>

        <Card>
          <CardHeader title="Last 30 days" description="Views per day (light) and register clicks (dark), in Bangladesh time." />
          <div className="overflow-x-auto px-5 py-5">
            <div className="flex h-44 min-w-[640px] items-end gap-1" role="img" aria-label={t("Bar chart of views and register clicks per day for the last 30 days")}>
              {a.daily.map((d) => (
                <div key={d.day} className="group relative flex h-full flex-1 flex-col justify-end" title={`${dayLabel(d.day)}: ${t("{views} views, {clicks} register clicks", { views: formatNumber(d.views, lang), clicks: formatNumber(d.registerClicks, lang) })}`}>
                  <div className="relative w-full rounded-t bg-brand-200" style={{ height: `${(d.views / max) * 100}%`, minHeight: d.views ? 3 : 0 }}>
                    <div className="absolute inset-x-0 bottom-0 rounded-t bg-brand-600" style={{ height: d.views ? `${Math.min(100, (d.registerClicks / d.views) * 100)}%` : 0 }} />
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-2 flex min-w-[640px] justify-between text-[11px] text-slate-500">
              <span>{dayLabel(a.daily[0].day)}</span>
              <span>{dayLabel(a.daily[Math.floor(a.daily.length / 2)].day)}</span>
              <span>{dayLabel(a.daily[a.daily.length - 1].day)}</span>
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader title="Where visitors came from" description="Counted when someone opens the event page for the first time." />
          <div className="space-y-3 px-5 py-5">
            {totalSourced === 0 ? (
              <p className="text-sm text-slate-600">{t("No visitors yet. Share your event link to get started.")}</p>
            ) : (
              a.sources
                .filter((s) => s.views > 0)
                .map((s) => {
                  const pct = Math.round((s.views / totalSourced) * 100);
                  return (
                    <div key={s.source}>
                      <div className="flex justify-between text-sm">
                        <span className="font-medium text-slate-700">{t(TRAFFIC_SOURCE_LABELS[s.source])}</span>
                        <span className="tabular-nums text-slate-600">
                          {formatNumber(s.views, lang)} ({formatNumber(pct, lang)}%)
                        </span>
                      </div>
                      <div className="mt-1 h-2 rounded-full bg-slate-100">
                        <div className="h-2 rounded-full bg-brand-500" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })
            )}
            <p className="pt-2 text-xs text-slate-500">
              {t("Apps like WhatsApp and Messenger often hide where a link was opened, so those visits can show as “Direct”. The share buttons on your event page tag links automatically. When you paste the link yourself, add ?utm_source=whatsapp (or facebook) to the end.")}
            </p>
          </div>
        </Card>
      </div>
    </>
  );
}
