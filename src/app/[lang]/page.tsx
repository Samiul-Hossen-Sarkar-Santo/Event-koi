import Link from "next/link";
import Form from "next/form";
import { Suspense } from "react";
import { connection } from "next/server";
import { ArrowRight, BarChart3, CalendarPlus, MessageSquare, Search, Share2, Sparkles } from "lucide-react";
import { Container, Skeleton } from "@/components/ui/misc";
import { ButtonLink, buttonClass } from "@/components/ui/button";
import { EventGrid, EventGridSkeleton } from "@/components/events/event-card";
import { CategoryIcon } from "@/components/events/category-icon";
import { listUpcoming, platformCounts } from "@/server/services/events";
import { listActiveCategories } from "@/server/services/categories";
import { controlClass } from "@/components/ui/styles";
import { cn } from "@/lib/utils";
import { getT } from "@/i18n/server";
import { formatNumber } from "@/lib/datetime";

export default async function HomePage() {
  const { t } = await getT();
  return (
    <>
      <section className="relative overflow-hidden border-b border-line bg-gradient-to-b from-brand-50 via-surface to-surface">
        <div aria-hidden className="pointer-events-none absolute -right-32 -top-32 size-[28rem] rounded-full bg-brand-200/40 blur-3xl" />
        <Container className="relative py-16 sm:py-24">
          <p className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-surface px-3 py-1 text-xs font-semibold text-brand-800">
            <Sparkles className="size-3.5" aria-hidden /> {t("Hackathons · CPCs · Bizcomps · Quizzes · Olympiads · Science fairs")}</p>
          <h1 className="mt-5 max-w-3xl text-4xl font-extrabold leading-[1.1] text-ink sm:text-6xl">
            {t("One place.")}{" "}<span className="text-brand-700">{t("All events.")}</span> {t("No stress.")}</h1>
          <p className="mt-5 max-w-2xl text-lg text-slate-600">
            {t("Stop digging through a dozen Facebook pages. Find competitions, workshops and fests from clubs and organizers across Bangladesh, and never miss a deadline again.")}</p>
          <Form action="/events" className="mt-8 flex max-w-2xl flex-col gap-2 sm:flex-row">
            <label className="relative flex-1">
              <span className="sr-only">{t("Search events")}</span>
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-slate-400" aria-hidden />
              <input name="q" type="search" placeholder={t("Try “hackathon”, “math olympiad” or “Dhaka”")} className={cn(controlClass, "h-12 border-line pl-11 text-base")} maxLength={100} />
            </label>
            <button type="submit" className={buttonClass("primary", "lg")}>
              {t("Find events")}</button>
          </Form>
          <Suspense fallback={<Skeleton className="mt-6 h-5 w-72" />}>
            <Counts />
          </Suspense>
        </Container>
      </section>

      <Container className="py-14">
        <SectionTitle title="Explore by category" href="/categories" linkLabel="All categories" />
        <Suspense fallback={<div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-24" />)}</div>}>
          <CategoryStrip />
        </Suspense>
      </Container>

      <Container className="pb-14">
        <SectionTitle title="Happening soon" href="/events" linkLabel="Browse all events" />
        <Suspense fallback={<EventGridSkeleton count={6} />}>
          <UpcomingEvents />
        </Suspense>
      </Container>

      <Suspense fallback={null}>
        <Trending />
      </Suspense>

      <Suspense fallback={null}>
        <ClosingSoon />
      </Suspense>

      <section className="border-y border-line bg-night text-white">
        <Container className="grid gap-10 py-16 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-night-accent">{t("For clubs and organizers")}</p>
            <h2 className="mt-3 text-3xl font-extrabold sm:text-4xl">{t("Put your event in front of the students who are looking for it.")}</h2>
            <p className="mt-4 text-night-muted">
              {t("Free to post. Keep using your own Google Form or registration page. We send people to it, answer their questions in one inbox, and show you what is working.")}</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <ButtonLink href="/signup?role=organizer" size="lg">
                {t("Create an organizer account")}{" "}<ArrowRight className="size-4" aria-hidden />
              </ButtonLink>
              <ButtonLink href="/organizers" size="lg" variant="outlineDark">
                How it works
              </ButtonLink>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              { icon: CalendarPlus, title: t("Post in minutes"), text: t("Details, deadline, prizes, rules and FAQs on one clean page.") },
              { icon: Share2, title: t("Share-ready links"), text: t("Rich previews on Facebook, Messenger and WhatsApp.") },
              { icon: MessageSquare, title: t("One Q&A inbox"), text: t("Answer questions once and publish the answer for everyone.") },
              { icon: BarChart3, title: t("See what works"), text: t("Views, saves and registration clicks for every event.") },
            ].map((f) => (
              <div key={f.title} className="rounded-xl border border-night-line bg-night-2/60 p-5">
                <f.icon className="size-6 text-night-accent" aria-hidden />
                <h3 className="mt-3 font-semibold">{f.title}</h3>
                <p className="mt-1 text-sm text-night-muted">{f.text}</p>
              </div>
            ))}
          </div>
        </Container>
      </section>
    </>
  );
}

async function SectionTitle({ title, href, linkLabel }: { title: string; href: string; linkLabel: string }) {
  const { t } = await getT();
  return (
    <div className="mb-6 flex items-end justify-between gap-4">
      <h2 className="text-2xl font-bold text-ink">{t(title)}</h2>
      <Link href={href} className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:underline">
        {t(linkLabel)} <ArrowRight className="size-4" aria-hidden />
      </Link>
    </div>
  );
}

async function Counts() {
  const { t, lang } = await getT();
  await connection();
  const { upcoming, organizers } = await platformCounts();
  if (upcoming === 0) return <p className="mt-6 text-sm text-slate-600">{t("New events are added every week.")}</p>;
  return (
    <p className="mt-6 text-sm text-slate-600">
      {t(upcoming === 1 ? "{events} upcoming event from {organizers} organizer" : organizers === 1 ? "{events} upcoming events from {organizers} organizer" : "{events} upcoming events from {organizers} organizers", {
        events: formatNumber(upcoming, lang),
        organizers: formatNumber(organizers, lang),
      })}
    </p>
  );
}

async function CategoryStrip() {
  await connection();
  const { t } = await getT();
  const cats = (await listActiveCategories()).filter((c) => c.slug !== "other").slice(0, 8);
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
      {cats.map((c) => (
        <Link
          key={c.slug}
          href={`/events?category=${c.slug}`}
          className="group flex flex-col items-center gap-2 rounded-xl border border-line bg-surface p-4 text-center transition hover:border-brand-300 hover:shadow-sm"
        >
          <span className="flex size-10 items-center justify-center rounded-lg" style={{ background: `${c.color}1a`, color: c.color }}>
            <CategoryIcon icon={c.icon} className="size-5" />
          </span>
          <span className="text-xs font-semibold text-slate-800">{t(c.name)}</span>
          <span className="text-[11px] text-slate-500">{c.eventCount ? t("{count} upcoming", { count: c.eventCount }) : " "}</span>
        </Link>
      ))}
    </div>
  );
}

async function UpcomingEvents() {
  const { t } = await getT();
  await connection();
  const [events, cats] = await Promise.all([listUpcoming({ limit: 6 }), listActiveCategories()]);
  const map = new Map(cats.map((c) => [c.slug, c]));
  if (!events.length) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-surface p-10 text-center">
        <p className="font-semibold text-ink">{t("No upcoming events yet")}</p>
        <p className="mt-1 text-sm text-slate-600">{t("Organizing something? Be the first to post it.")}</p>
        <ButtonLink href="/signup?role=organizer" className="mt-4">
          Post an event
        </ButtonLink>
      </div>
    );
  }
  return <EventGrid events={events} categories={map} now={new Date()} />;
}

async function ClosingSoon() {
  await connection();
  const [events, cats] = await Promise.all([listUpcoming({ limit: 3, sort: "deadline" }), listActiveCategories()]);
  if (!events.length) return null;
  const map = new Map(cats.map((c) => [c.slug, c]));
  return (
    <Container className="pb-14">
      <SectionTitle title="Registration closing soon" href="/events?sort=deadline" linkLabel="See all deadlines" />
      <EventGrid events={events} categories={map} now={new Date()} />
    </Container>
  );
}

async function Trending() {
  await connection();
  const [events, cats] = await Promise.all([listUpcoming({ limit: 3, sort: "trending" }), listActiveCategories()]);
  if (!events.length) return null;
  const map = new Map(cats.map((c) => [c.slug, c]));
  return (
    <Container className="pb-14">
      <SectionTitle title="Trending this week" href="/events?sort=trending" linkLabel="See what's trending" />
      <EventGrid events={events} categories={map} now={new Date()} />
    </Container>
  );
}
