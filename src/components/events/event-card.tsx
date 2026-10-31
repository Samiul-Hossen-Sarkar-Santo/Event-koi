import Link from "next/link";
import { CalendarDays, Clock, Eye, MapPin, Wifi } from "lucide-react";
import type { CategoryDTO, EventCardDTO } from "@/lib/types";
import { dateBadge, formatCompact, formatEventWhen, formatNumber, formatShortDate } from "@/lib/datetime";
import { imageUrl } from "@/lib/utils";
import { EVENT_MODE_LABELS, EVENT_STATUS_LABELS } from "@/lib/constants";
import { makeT } from "@/i18n/translate";
import type { Lang } from "@/i18n/config";
import { getT } from "@/i18n/server";
import { Badge } from "@/components/ui/misc";
import { CategoryIcon } from "./category-icon";

export function EventCover({ event, category, className = "h-44" }: { event: Pick<EventCardDTO, "coverUrl" | "title">; category?: CategoryDTO; className?: string }) {
  const src = imageUrl(event.coverUrl, { w: 800, h: 450 });
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" loading="lazy" className={`w-full object-cover ${className}`} />;
  }
  const color = category?.color ?? "#c2410c";
  return (
    <div className={`flex w-full items-center justify-center ${className}`} style={{ background: `linear-gradient(135deg, ${color}22, ${color}55)` }} aria-hidden>
      <CategoryIcon icon={category?.icon ?? "calendar"} className="size-12 opacity-70" />
    </div>
  );
}

export function EventCard({ event, category, now, lang = "en" }: { event: EventCardDTO; category?: CategoryDTO; now: Date; lang?: Lang }) {
  const t = makeT(lang);
  const badge = dateBadge(event.startAt, lang);
  const deadlineSoon =
    event.registrationDeadline && event.registrationDeadline > now && event.registrationDeadline.getTime() - now.getTime() < 3 * 86400_000;
  const closed = event.registrationDeadline && event.registrationDeadline < now;
  const past = (event.endAt ?? event.startAt) < now;
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-xl border border-line bg-surface shadow-xs transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative">
        <EventCover event={event} category={category} />
        <div className="absolute left-3 top-3 flex flex-col items-center rounded-lg bg-surface/95 px-2.5 py-1 text-center shadow-sm">
          <span className="text-[10px] font-bold tracking-wide text-brand-700">{badge.month}</span>
          <span className="text-lg font-extrabold leading-none text-ink">{badge.day}</span>
        </div>
        {event.status !== "published" && (
          <Badge tone={event.status === "suspended" ? "red" : "amber"} className="absolute right-3 top-3">
            {t(EVENT_STATUS_LABELS[event.status])}
          </Badge>
        )}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <div className="mb-2 flex flex-wrap items-center gap-1.5">
          {category && (
            <Badge tone="brand">
              <CategoryIcon icon={category.icon} className="size-3" />
              {t(category.name)}
            </Badge>
          )}
          {event.mode !== "in_person" && <Badge tone="blue">{t(EVENT_MODE_LABELS[event.mode])}</Badge>}
          {past ? <Badge>{t("Ended")}</Badge> : closed ? <Badge>{t("Registration closed")}</Badge> : deadlineSoon ? <Badge tone="red">{t("Closing soon")}</Badge> : null}
        </div>
        <h3 className="line-clamp-2 text-base font-bold text-ink">
          <Link href={`/events/${event.slug}`} className="after:absolute after:inset-0 focus:outline-none">
            {event.title}
          </Link>
        </h3>
        <p className="mt-1 line-clamp-2 text-sm text-slate-600">{event.summary}</p>
        <div className="mt-auto space-y-1.5 pt-4 text-sm text-slate-600">
          <p className="flex items-center gap-2">
            <CalendarDays className="size-4 shrink-0 text-slate-400" aria-hidden />
            <span className="truncate">{formatEventWhen(event.startAt, undefined, lang)}</span>
          </p>
          <p className="flex items-center gap-2">
            {event.mode === "online" ? <Wifi className="size-4 shrink-0 text-slate-400" aria-hidden /> : <MapPin className="size-4 shrink-0 text-slate-400" aria-hidden />}
            <span className="truncate">{event.mode === "online" ? t("Online") : [event.venue, event.city].filter(Boolean).join(", ")}</span>
          </p>
          {event.registrationDeadline && !closed && !past && (
            <p className="flex items-center gap-2">
              <Clock className="size-4 shrink-0 text-slate-400" aria-hidden />
              <span>{t("Register by {date}", { date: formatShortDate(event.registrationDeadline, lang) })}</span>
            </p>
          )}
        </div>
        <div className="mt-3 flex items-center gap-3 border-t border-line pt-3 text-xs text-slate-500">
          <p className="min-w-0 flex-1 truncate">
            {t("by")} <span className="font-medium text-slate-700">{event.organizer.organization || event.organizer.name}</span>
            {event.fee && <span> &middot; {event.fee}</span>}
          </p>
          {event.stats.views > 0 && (
            <span className="inline-flex shrink-0 items-center gap-1" title={t("Counted once per person")}>
              <Eye className="size-3.5" aria-hidden />
              <span className="sr-only">{t(event.stats.views === 1 ? "{count} view" : "{count} views", { count: formatNumber(event.stats.views, lang) })}</span>
              <span aria-hidden>{formatCompact(event.stats.views, lang)}</span>
            </span>
          )}
        </div>
      </div>
    </article>
  );
}

export async function EventGrid({ events, categories, now }: { events: EventCardDTO[]; categories: Map<string, CategoryDTO>; now: Date }) {
  const { lang } = await getT();
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {events.map((e) => (
        <EventCard key={e.id} event={e} category={categories.get(e.category)} now={now} lang={lang} />
      ))}
    </div>
  );
}

export function EventGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="overflow-hidden rounded-xl border border-line bg-surface">
          <div className="h-44 animate-pulse bg-slate-200/70" />
          <div className="space-y-2 p-4">
            <div className="h-4 w-1/3 animate-pulse rounded bg-slate-200/70" />
            <div className="h-5 w-4/5 animate-pulse rounded bg-slate-200/70" />
            <div className="h-4 w-full animate-pulse rounded bg-slate-200/70" />
            <div className="h-4 w-2/3 animate-pulse rounded bg-slate-200/70" />
          </div>
        </div>
      ))}
    </div>
  );
}
