import Link from "next/link";
import { CalendarDays, Clock, Eye, MapPin, Wifi } from "lucide-react";
import type { CategoryDTO, EventCardDTO } from "@/lib/types";
import { dateBadge, formatCompact, formatEventWhen, formatNumber, formatShortDate } from "@/lib/datetime";
import { imageUrl, truncate } from "@/lib/utils";
import { EVENT_MODE_LABELS, EVENT_STATUS_LABELS } from "@/lib/constants";
import { makeT } from "@/i18n/translate";
import type { Lang } from "@/i18n/config";
import { getT } from "@/i18n/server";
import { Badge } from "@/components/ui/misc";
import { posterTone } from "./poster";
import { LogoMark } from "@/components/layout/logo";

/**
 * The event's cover. Without an uploaded image the event becomes its own flat street poster:
 * its category's field colour, its title set large, and the koi in the corner.
 */
export function EventCover({
  event,
  category,
  className = "aspect-[16/10]",
  size = "card",
}: {
  event: Pick<EventCardDTO, "coverUrl" | "title">;
  category?: CategoryDTO;
  className?: string;
  size?: "card" | "hero";
}) {
  const src = imageUrl(event.coverUrl, size === "hero" ? { w: 1600, h: 840 } : { w: 800, h: 500 });
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" loading={size === "hero" ? undefined : "lazy"} className={`w-full object-cover ${className}`} />;
  }
  const tone = posterTone(category?.slug);
  return (
    <div className={`relative flex w-full flex-col justify-end overflow-hidden ${className}`} style={{ background: tone.bg, color: tone.ink }} aria-hidden>
      <LogoMark variant={tone.mark} className={size === "hero" ? "swim absolute -bottom-8 -right-6 size-[78%] max-w-[22rem]" : "absolute -right-5 -top-6 size-28 -rotate-12 transition-transform duration-500 group-hover:-rotate-[24deg]"} />
      <span className={size === "hero" ? "absolute left-6 top-7 font-semibold sm:left-8" : "absolute left-5 top-5 max-w-[60%] text-sm font-semibold"}>{category?.name}</span>
      {size === "card" && <span className="font-display pointer-events-none relative z-[1] line-clamp-2 px-5 pb-4 pr-10 text-[2rem]">{truncate(event.title, 38)}</span>}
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
  const where = event.mode === "online" ? t("Online") : [event.venue, event.city].filter(Boolean).join(", ");
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-card bg-surface transition-transform duration-300 hover:-translate-y-1">
      <div className="relative">
        <EventCover event={category ? { ...event } : event} category={category ? { ...category, name: t(category.name) } : undefined} />
        {event.status !== "published" && (
          <Badge tone={event.status === "suspended" ? "red" : "amber"} className="absolute left-4 top-12">
            {t(EVENT_STATUS_LABELS[event.status])}
          </Badge>
        )}
      </div>
      <div className="flex flex-1 flex-col px-5 pb-5 pt-4">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <span className="tabular font-display pointer-events-none relative z-[1] mr-1 text-[2rem] text-brand-600">
            {badge.day} {badge.month}
          </span>
          {event.mode !== "in_person" && <Badge tone="blue">{t(EVENT_MODE_LABELS[event.mode])}</Badge>}
          {past ? <Badge>{t("Ended")}</Badge> : closed ? <Badge>{t("Registration closed")}</Badge> : deadlineSoon ? <Badge tone="amber">{t("Closing soon")}</Badge> : null}
        </div>
        <h3 className="line-clamp-2 text-lg font-bold leading-snug text-ink">
          <Link href={`/events/${event.slug}`} className="after:absolute after:inset-0 after:rounded-card focus:outline-none">
            {event.title}
          </Link>
        </h3>
        <p className="mt-1 line-clamp-2 text-muted">{event.summary}</p>
        <div className="mt-auto space-y-1.5 pt-4 text-ink">
          <p className="flex items-center gap-2">
            <CalendarDays className="size-4 shrink-0 text-muted" aria-hidden />
            <span className="truncate">{formatEventWhen(event.startAt, undefined, lang)}</span>
          </p>
          <p className="flex items-center gap-2">
            {event.mode === "online" ? <Wifi className="size-4 shrink-0 text-muted" aria-hidden /> : <MapPin className="size-4 shrink-0 text-muted" aria-hidden />}
            <span className="truncate">{where}</span>
          </p>
          {event.registrationDeadline && !closed && !past && (
            <p className="flex items-center gap-2 font-semibold">
              <Clock className="size-4 shrink-0 text-brand-600" aria-hidden />
              <span>{t("Register by {date}", { date: formatShortDate(event.registrationDeadline, lang) })}</span>
            </p>
          )}
        </div>
        <div className="mt-4 flex items-center gap-3 text-sm text-muted">
          <p className="min-w-0 flex-1 truncate">
            {t("by")} <span className="font-semibold text-ink">{event.organizer.organization || event.organizer.name}</span>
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
    <div className="grid gap-x-5 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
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
        <div key={i} className="overflow-hidden rounded-card bg-surface">
          <div className="aspect-[16/10] animate-pulse bg-sunk" />
          <div className="space-y-2 p-5">
            <div className="h-4 w-1/3 animate-pulse rounded-full bg-sunk" />
            <div className="h-5 w-4/5 animate-pulse rounded-full bg-sunk" />
            <div className="h-4 w-full animate-pulse rounded-full bg-sunk" />
            <div className="h-4 w-2/3 animate-pulse rounded-full bg-sunk" />
          </div>
        </div>
      ))}
    </div>
  );
}
