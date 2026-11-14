import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { after, connection } from "next/server";
import { Suspense } from "react";
import {
  CalendarDays,
  CalendarPlus,
  ChevronRight,
  Clock,
  ExternalLink,
  Globe,
  Mail,
  MapPin,
  Pencil, Shield, Eye, Heart, History, Lock, BarChart3,
  Phone,
  Ticket,
  Trophy,
  Users,
  Wifi,
} from "lucide-react";
import { Alert, Avatar, Badge, Card, Container, RichText, Skeleton } from "@/components/ui/misc";
import { ButtonLink } from "@/components/ui/button";
import { EventCover, EventGrid } from "@/components/events/event-card";
import { CategoryIcon } from "@/components/events/category-icon";
import { FavoriteButton, ReportForm, ReportLink, ShareButtons } from "@/components/events/event-actions";
import { AskQuestionForm, SponsorInquiryForm } from "@/components/events/event-forms";
import { getCurrentUser } from "@/server/auth/session";
import { getEventBySlug, getOwnerStats, getPublishedEventMeta, listUpcoming, recordVisit } from "@/server/services/events";
import { getCategoryMap } from "@/server/services/categories";
import { isFavorite, listPublicQuestions } from "@/server/services/engagement";
import { getClientIp, getTrafficSource, getVisitorKey } from "@/server/security/request";
import { publicSettings } from "@/server/env";
import { formatCompact, formatDateTime, formatEventWhen, formatNumber, relativeTime } from "@/lib/datetime";
import { SPONSOR_TIER_LABELS, EVENT_MODE_LABELS } from "@/lib/constants";
import { imageUrl, truncate } from "@/lib/utils";
import type { CategoryDTO, EventDetailDTO } from "@/lib/types";
import { getT } from "@/i18n/server";
import { can } from "@/lib/event-team";

export async function generateMetadata({ params }: PageProps<"/[lang]/events/[slug]">): Promise<Metadata> {
  await connection();
  const [{ slug }, { t, lang }] = await Promise.all([params, getT()]);
  const e = await getPublishedEventMeta(slug);
  if (!e) return { title: t("Event not found"), robots: { index: false } };
  const where = e.mode === "online" ? t("Online") : [e.venue, e.city].filter(Boolean).join(", ");
  const description = truncate(`${formatEventWhen(e.startAt, undefined, lang)} · ${where}. ${e.summary}`, 200);
  const image = imageUrl(e.coverImage?.url, { w: 1200, h: 630 });
  return {
    title: e.title,
    description,
    alternates: { canonical: `/events/${e.slug}` },
    openGraph: {
      type: "website",
      title: e.title,
      description,
      url: `/events/${e.slug}`,
      images: image ? [{ url: image, width: 1200, height: 630, alt: e.title }] : undefined,
    },
    twitter: { card: image ? "summary_large_image" : "summary", title: e.title, description, images: image ? [image] : undefined },
  };
}

export default function EventPage({ params, searchParams }: PageProps<"/[lang]/events/[slug]">) {
  return (
    <Suspense fallback={<EventSkeleton />}>
      <EventContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

function EventSkeleton() {
  return (
    <Container className="py-8">
      <Skeleton className="h-4 w-48" />
      <Skeleton className="mt-6 h-64 w-full rounded-2xl" />
      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="space-y-3">
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
        </div>
        <Skeleton className="h-72 w-full rounded-xl" />
      </div>
    </Container>
  );
}

async function EventContent({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: PageProps<"/[lang]/events/[slug]">["searchParams"] }) {
  const { t, lang } = await getT();
  await connection();
  const [{ slug }, sp, viewer] = await Promise.all([params, searchParams, getCurrentUser()]);
  const found = await getEventBySlug(slug, viewer);
  if (!found) notFound();
  const { event, isOwner, role, isAdmin } = found;
  const now = new Date();

  const [categories, questions, saved, similar] = await Promise.all([
    getCategoryMap(),
    listPublicQuestions(event.id),
    viewer ? isFavorite(viewer.id, event.id) : Promise.resolve(false),
    listUpcoming({ limit: 3, category: event.category, excludeId: event.id }),
  ]);
  const category = categories.get(event.category);
  const { appUrl } = publicSettings();
  const pageUrl = `${appUrl}/events/${event.slug}`;
  const returnTo = `/events/${event.slug}`;

  if (event.status === "published" && !isOwner) {
    const [visitor, source, ip] = await Promise.all([getVisitorKey(viewer?.id), getTrafficSource(sp.utm_source), getClientIp()]);
    after(() => recordVisit(event.id, "view", visitor, source, new Date(), ip).catch(() => false));
  }
  const ownerStats = isOwner ? await getOwnerStats(event.id, viewer!.id) : null;

  const ended = (event.endAt ?? event.startAt) < now;
  const closed = Boolean(event.registrationDeadline && event.registrationDeadline < now);

  return (
    <>
      <JsonLd event={event} url={pageUrl} />
      <Container className="py-8">
        <nav aria-label={t("Breadcrumb")} className="mb-6 flex flex-wrap items-center gap-1 text-sm font-semibold text-muted">
          <Link href="/events" className="hover:text-brand-700">
            {t("Events")}</Link>
          <ChevronRight className="size-3.5" aria-hidden />
          {category && (
            <>
              <Link href={`/events?category=${category.slug}`} className="hover:text-brand-700">
                {t(category.name)}
              </Link>
              <ChevronRight className="size-3.5" aria-hidden />
            </>
          )}
          <span className="truncate text-ink">{event.title}</span>
        </nav>

        <div className="space-y-3">
          {sp.created === "1" && <Alert kind="success" title="Your event is live!">Share the link below so people can find it.</Alert>}
          {sp.updated === "1" && <Alert kind="success">Changes saved.</Alert>}
          {event.status === "draft" && isOwner && <Alert kind="warning" title="Draft">Only you can see this page. Publish it from the edit page when you are ready.</Alert>}
          {event.status === "draft" && !isOwner && isAdmin && <Alert kind="warning" title="Draft">Only the organizer and admins can see this page.</Alert>}
          {event.status === "suspended" && (isOwner || isAdmin) && (
            <Alert kind="error" title="This event is suspended by moderators and hidden from the public.">
              {event.moderationReason ? `${t("Reason: {reason}.", { reason: event.moderationReason })} ` : ""}
              {isOwner ? t("Edit the event to fix the problem, then contact us to request a review.") : null}
            </Alert>
          )}
          {event.removalRequest && (isOwner || isAdmin) && (
            <Alert kind="warning" title={event.removalRequest.kind === "delete" ? "Deletion requested" : "Unpublishing requested"}>
              {isOwner
                ? t("An admin will review your request. The event stays visible until then.")
                : event.removalRequest.kind === "delete"
                  ? t("The organizer asked for this event to be deleted. Review it in the admin panel.")
                  : t("The organizer asked for this event to be unpublished. Review it in the admin panel.")}
            </Alert>
          )}
        </div>

        <div className="mt-4 grid items-end gap-8 lg:grid-cols-12">
          <div className="enter min-w-0 lg:col-span-7">
            <h1 className="font-display text-[2.75rem] text-ink sm:text-[4rem]">{event.title}</h1>
            <p className="mt-4 max-w-2xl text-xl leading-snug text-ink">{event.summary}</p>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              {category && (
                <Badge tone="brand">
                  <CategoryIcon icon={category.icon} className="size-3" /> {t(category.name)}
                </Badge>
              )}
              <Badge tone={event.mode === "in_person" ? "slate" : "blue"}>{t(EVENT_MODE_LABELS[event.mode])}</Badge>
              {ended && <Badge>Ended</Badge>}
              {event.stats.views > 0 && (
                <span className="inline-flex items-center gap-1 text-sm text-muted" title={t("Counted once per person")}>
                  <Eye className="size-3.5" aria-hidden />
                  {t(event.stats.views === 1 ? "{count} view" : "{count} views", { count: formatCompact(event.stats.views, lang) })}
                </span>
              )}
            </div>

            <Link href={event.organizer.username ? `/o/${event.organizer.username}` : "#"} className="press mt-6 inline-flex items-center gap-3 rounded-full py-1 pl-1 pr-5 hover:bg-sunk">
              <Avatar name={event.organizer.organization || event.organizer.name} url={event.organizer.avatarUrl} size={44} />
              <span className="text-sm">
                <span className="block text-muted">{t("Organized by")}</span>
                <span className="font-semibold text-ink">{event.organizer.organization || event.organizer.name}</span>
              </span>
            </Link>
          </div>
          <div className="overflow-hidden rounded-card lg:col-span-5">
            <EventCover event={event} category={category ? { ...category, name: t(category.name) } : undefined} className="aspect-[16/10]" size="hero" />
          </div>
        </div>

        <div className="mt-14 grid gap-10 lg:grid-cols-[1fr_380px]">
          <div className="min-w-0">

            <Section title="About this event">
              <RichText text={event.description} className="text-lg" />
            </Section>

            {(event.eligibility || event.teamSize) && (
              <Section title="Who can join">
                <dl className="grid gap-4 sm:grid-cols-2">
                  {event.eligibility && <Fact icon={<Users className="size-4" />} label="Eligibility" value={event.eligibility} />}
                  {event.teamSize && <Fact icon={<Users className="size-4" />} label="Team size" value={event.teamSize} />}
                </dl>
              </Section>
            )}

            {event.prizes && (
              <Section title="Prizes" icon={<Trophy className="size-6 text-brand-600" />}>
                <RichText text={event.prizes} />
              </Section>
            )}
            {event.schedule && (
              <Section title="Schedule">
                <RichText text={event.schedule} />
              </Section>
            )}
            {event.rules && (
              <Section title="Rules">
                <RichText text={event.rules} />
              </Section>
            )}

            {event.speakers.length > 0 && (
              <Section title="Speakers and judges">
                <ul className="grid gap-3 sm:grid-cols-2">
                  {event.speakers.map((s, i) => (
                    <li key={i} className="flex items-center gap-3 rounded-full bg-surface p-2 pr-5">
                      <Avatar name={s.name} size={40} />
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-ink">{s.name}</p>
                        {s.title && <p className="truncate text-sm text-muted">{s.title}</p>}
                      </div>
                    </li>
                  ))}
                </ul>
              </Section>
            )}

            {event.faqs.length > 0 && (
              <Section title="Frequently asked questions">
                <div className="divide-y divide-line overflow-hidden rounded-card bg-surface">
                  {event.faqs.map((f, i) => (
                    <details key={i} className="group p-5">
                      <summary className="cursor-pointer list-none font-semibold text-ink [&::-webkit-details-marker]:hidden">
                        <span className="mr-2 inline-block text-brand-600 transition group-open:rotate-90">›</span>
                        {f.question}
                      </summary>
                      <p className="mt-2 whitespace-pre-line pl-5 text-ink">{f.answer}</p>
                    </details>
                  ))}
                </div>
              </Section>
            )}

            <Section title="Questions and answers">
              {questions.length > 0 && (
                <ul className="mb-6 space-y-4">
                  {questions.map((q) => (
                    <li key={q.id} className="rounded-card bg-surface p-5">
                      <p className="font-semibold text-ink">{q.question}</p>
                      <p className="mt-0.5 text-sm text-muted">
                        {t("Asked by")}{" "}{q.askerName}
                        {q.answeredAt ? ` · ${t("answered {time}", { time: relativeTime(q.answeredAt, now, lang) })}` : ""}
                      </p>
                      <p className="mt-3 whitespace-pre-line rounded-2xl bg-canvas px-4 py-3 text-ink">{q.answer}</p>
                    </li>
                  ))}
                </ul>
              )}
              <AskQuestionForm eventId={event.id} signedIn={Boolean(viewer)} verified={Boolean(viewer?.emailVerified)} isOwner={isOwner} returnTo={returnTo} />
            </Section>

            {event.sponsors.length > 0 && (
              <Section title="Sponsors and partners">
                <ul className="flex flex-wrap gap-2">
                  {event.sponsors.map((s, i) => (
                    <li key={i}>
                      {s.website ? (
                        <a href={s.website} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1.5 rounded-full border-2 border-line bg-surface px-3 py-2 text-sm font-medium hover:border-brand-300">
                          {s.name} <span className="text-sm text-muted">{t(SPONSOR_TIER_LABELS[s.tier])}</span>
                        </a>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-line bg-surface px-3 py-2 text-sm font-medium">
                          {s.name} <span className="text-sm text-muted">{t(SPONSOR_TIER_LABELS[s.tier])}</span>
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </Section>
            )}

            {!isOwner && event.status === "published" && !ended && (
              <Section title="Want to sponsor this event?">
                <details className="rounded-card bg-surface p-4">
                  <summary className="cursor-pointer font-semibold text-brand-700">{t("Send a sponsorship inquiry to the organizers")}</summary>
                  <div className="relative mt-4">
                    <SponsorInquiryForm eventId={event.id} />
                  </div>
                </details>
              </Section>
            )}

            {!isOwner && (
              <div className="mt-12">
                <ReportForm id="report" targetType="event" targetId={event.id} signedIn={Boolean(viewer)} returnTo={returnTo} label="Report this event" />
              </div>
            )}
          </div>

          <aside className="lg:sticky lg:top-24 lg:self-start">
            <Card className="p-6">
              <ul className="space-y-5">
                <li className="flex gap-3">
                  <CalendarDays className="mt-0.5 size-5 shrink-0 text-brand-600" aria-hidden />
                  <div>
                    <p className="font-semibold text-ink">{formatEventWhen(event.startAt, event.endAt, lang)}</p>
                    <p className="text-sm text-muted">{t("Bangladesh time (GMT+6)")}</p>
                  </div>
                </li>
                {event.registrationDeadline && (
                  <li className="flex gap-3">
                    <Clock className="mt-0.5 size-5 shrink-0 text-brand-600" aria-hidden />
                    <div>
                      <p className="font-semibold text-ink">{closed ? t("Registration closed") : t("Registration deadline")}</p>
                      <p className="text-ink">
                        {formatDateTime(event.registrationDeadline, lang)}
                        {!closed && <span className="ml-1 inline-block rounded-full bg-gold px-2 text-sm font-bold text-gold-ink">{relativeTime(event.registrationDeadline, now, lang)}</span>}
                      </p>
                    </div>
                  </li>
                )}
                <li className="flex gap-3">
                  {event.mode === "online" ? <Wifi className="mt-0.5 size-5 shrink-0 text-brand-600" aria-hidden /> : <MapPin className="mt-0.5 size-5 shrink-0 text-brand-600" aria-hidden />}
                  <div>
                    <p className="font-semibold text-ink">{event.mode === "online" ? t("Online event") : event.venue}</p>
                    {event.mode !== "online" && event.city && <p className="text-ink">{event.city}</p>}
                    {event.mode === "hybrid" && <p className="text-sm text-muted">{t("Also online")}</p>}
                    {event.mode !== "online" && event.venue && (
                      <a
                        className="text-sm font-semibold text-brand-700 underline-offset-4 hover:underline"
                        target="_blank"
                        rel="noopener noreferrer"
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([event.venue, event.city].filter(Boolean).join(", "))}`}
                      >
                        {t("Open in Maps")}</a>
                    )}
                  </div>
                </li>
                {event.fee && (
                  <li className="flex gap-3">
                    <Ticket className="mt-0.5 size-5 shrink-0 text-brand-600" aria-hidden />
                    <div>
                      <p className="font-semibold text-ink">{event.fee}</p>
                      <p className="text-sm text-muted">{t("Registration fee")}</p>
                    </div>
                  </li>
                )}
              </ul>

              <div className="mt-6 space-y-2.5">
                {event.registrationUrl && !ended && !closed && event.status === "published" ? (
                  <a href={`/go/${event.id}`} target="_blank" rel="noopener" className="press flex h-14 w-full items-center justify-center gap-2 rounded-full bg-koi text-lg font-bold text-white hover:bg-koi-hover">
                    {t("Register now")}{" "}<ExternalLink className="size-4" aria-hidden />
                  </a>
                ) : (
                  <p className="rounded-full bg-sunk px-4 py-3.5 text-center font-semibold text-muted">
                    {ended ? t("This event has ended") : closed ? t("Registration is closed") : t("Registration details coming soon")}
                  </p>
                )}
                {event.registrationUrl && !ended && !closed && (
                  <p className="text-center text-sm text-muted">{t("Registration is handled by the organizer on their own site.")}</p>
                )}
                <div className="flex gap-2 pt-1">
                  <FavoriteButton eventId={event.id} initial={saved} signedIn={Boolean(viewer)} returnTo={returnTo} />
                  {!ended && (
                    <a href={`/events/${event.slug}/calendar`} className="press inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full border-2 border-line bg-surface px-3 text-sm font-semibold text-ink hover:border-ink/40">
                      <CalendarPlus className="size-4" aria-hidden /> {t("Add to calendar")}</a>
                  )}
                </div>
                {event.stats.favorites > 0 && (
                  <p className="flex items-center justify-center gap-1.5 text-sm text-muted">
                    <Heart className="size-3.5 fill-brand-600 text-brand-600" aria-hidden />
                    {t(event.stats.favorites === 1 ? "{count} person saved this" : "{count} people saved this", { count: formatNumber(event.stats.favorites, lang) })}
                  </p>
                )}
                {can(role, "edit") && (
                  <ButtonLink href={`/organizer/events/${event.id}/edit`} variant="dark" className="w-full">
                    <Pencil className="size-4" aria-hidden /> {t("Edit event")}</ButtonLink>
                )}
                {isAdmin && !isOwner && (
                  <ButtonLink href={`/admin/events?q=${encodeURIComponent(event.title)}`} variant="outline" className="w-full">
                    <Shield className="size-4" aria-hidden /> {t("Moderate in admin panel")}
                  </ButtonLink>
                )}
                {isAdmin && (
                  <ButtonLink href={`/admin/events/${event.id}/history`} variant="ghost" size="sm" className="w-full">
                    <History className="size-4" aria-hidden /> {t("Edit history")}
                  </ButtonLink>
                )}
              </div>

              {(event.contact.email || event.contact.phone || event.contact.website || event.contact.facebook) && (
                <div className="mt-6 pt-2">
                  <p className="mb-2 text-sm font-bold text-ink">{t("Contact the organizers")}</p>
                  <ul className="space-y-1.5 text-sm">
                    {event.contact.email && (
                      <li className="flex items-center gap-2">
                        <Mail className="size-4 text-slate-400" aria-hidden />
                        <a href={`mailto:${event.contact.email}`} className="truncate text-brand-700 hover:underline">
                          {event.contact.email}
                        </a>
                      </li>
                    )}
                    {event.contact.phone && (
                      <li className="flex items-center gap-2">
                        <Phone className="size-4 text-slate-400" aria-hidden />
                        <a href={`tel:${event.contact.phone.replace(/[^\d+]/g, "")}`} className="text-brand-700 hover:underline">
                          {event.contact.phone}
                        </a>
                      </li>
                    )}
                    {event.contact.website && (
                      <li className="flex items-center gap-2">
                        <Globe className="size-4 text-slate-400" aria-hidden />
                        <a href={event.contact.website} target="_blank" rel="noopener noreferrer nofollow" className="truncate text-brand-700 hover:underline">
                          {t("Website")}</a>
                      </li>
                    )}
                    {event.contact.facebook && (
                      <li className="flex items-center gap-2">
                        <Globe className="size-4 text-slate-400" aria-hidden />
                        <a href={event.contact.facebook} target="_blank" rel="noopener noreferrer nofollow" className="truncate text-brand-700 hover:underline">
                          {t("Facebook page")}</a>
                      </li>
                    )}
                  </ul>
                </div>
              )}
              {ownerStats && (
                <div className="mt-6 rounded-2xl bg-canvas p-4">
                  <p className="flex items-center gap-1.5 text-sm font-semibold text-muted">
                    <Lock className="size-3.5" aria-hidden /> {t("Only you can see this")}
                  </p>
                  <dl className="mt-2 grid grid-cols-3 gap-2 text-center">
                    {[
                      { label: t("Views"), value: ownerStats.views },
                      { label: t("Register clicks"), value: ownerStats.registrationClicks },
                      { label: t("Saves"), value: ownerStats.favorites },
                    ].map((s) => (
                      <div key={s.label}>
                        <dd className="tabular font-display text-[2rem] text-ink">{formatNumber(s.value, lang)}</dd>
                        <dt className="text-[0.8125rem] text-muted">{s.label}</dt>
                      </div>
                    ))}
                  </dl>
                  <Link href={`/organizer/events/${event.id}/stats`} className="mt-3 flex items-center justify-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline">
                    <BarChart3 className="size-3.5" aria-hidden /> {t("Daily views and traffic sources")}
                  </Link>
                  {ownerStats.views > 0 && (
                    <p className="mt-2 text-center text-sm text-muted">
                      {t("{ctr}% of viewers clicked Register", { ctr: formatNumber(Math.round((ownerStats.registrationClicks / ownerStats.views) * 1000) / 10, lang) })}
                    </p>
                  )}
                </div>
              )}
              <div className="mt-6 pt-2">
                <p className="mb-2 text-sm font-bold text-ink">{t("Share")}</p>
                <ShareButtons url={pageUrl} title={event.title} />
              </div>
              {!isOwner && (
                <div className="mt-4 text-right">
                  <ReportLink signedIn={Boolean(viewer)} returnTo={returnTo} />
                </div>
              )}
            </Card>
            <p className="mt-4 px-2 text-[0.8125rem] leading-relaxed text-muted">
              {t("Event Koi lists this event on behalf of its organizer and does not run it. Check details with the organizer before paying any fee.")}{" "}<Link href="/disclaimer" className="underline">{t("Learn more")}</Link>
            </p>
          </aside>
        </div>

        {similar.length > 0 && (
          <section className="mt-24">
            <h2 className="font-display mb-8 text-[2.75rem] text-ink sm:text-[3.5rem]">{category ? t("More {category} you might like", { category: lang === "en" ? category.name.toLowerCase() : t(category.name) }) : t("More events you might like")}</h2>
            <EventGrid events={similar} categories={categories as Map<string, CategoryDTO>} now={now} />
          </section>
        )}
      </Container>
    </>
  );
}

async function Section({ title, icon, children }: { title: string; icon?: React.ReactNode; children: React.ReactNode }) {
  const { t } = await getT();
  return (
    <section className="mt-12">
      <h2 className="font-display mb-4 flex items-center gap-2 text-[2.25rem] text-ink">
        {icon}
        {t(title)}
      </h2>
      {children}
    </section>
  );
}

async function Fact({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  const { t } = await getT();
  return (
    <div className="rounded-2xl bg-surface p-4">
      <dt className="flex items-center gap-1.5 text-sm font-semibold text-muted">
        {icon}
        {t(label)}
      </dt>
      <dd className="mt-1 text-ink">{value}</dd>
    </div>
  );
}

/** schema.org Event structured data for search engines. */
function JsonLd({ event, url }: { event: EventDetailDTO; url: string }) {
  if (event.status !== "published") return null;
  const attendance =
    event.mode === "online"
      ? "https://schema.org/OnlineEventAttendanceMode"
      : event.mode === "hybrid"
        ? "https://schema.org/MixedEventAttendanceMode"
        : "https://schema.org/OfflineEventAttendanceMode";
  const data = {
    "@context": "https://schema.org",
    "@type": "Event",
    name: event.title,
    description: event.summary,
    startDate: event.startAt.toISOString(),
    endDate: (event.endAt ?? event.startAt).toISOString(),
    eventAttendanceMode: attendance,
    eventStatus: "https://schema.org/EventScheduled",
    url,
    image: event.coverUrl ? [event.coverUrl] : undefined,
    location:
      event.mode === "online"
        ? { "@type": "VirtualLocation", url }
        : { "@type": "Place", name: event.venue, address: { "@type": "PostalAddress", addressLocality: event.city || undefined, addressCountry: "BD" } },
    organizer: { "@type": "Organization", name: event.organizer.organization || event.organizer.name },
  };
  // Escape "<" so user content can never close the script tag.
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
