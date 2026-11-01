import Link from "next/link";
import Form from "next/form";
import { Suspense } from "react";
import { connection } from "next/server";
import { ArrowRight, ArrowUpRight, Search } from "lucide-react";
import { Container, Skeleton } from "@/components/ui/misc";
import { ButtonLink, buttonClass } from "@/components/ui/button";
import { EventGrid, EventGridSkeleton } from "@/components/events/event-card";
import { HeroAsk, type HeroWord } from "@/components/home/hero-ask";
import { listUpcoming, platformCounts } from "@/server/services/events";
import { listActiveCategories } from "@/server/services/categories";
import { cn } from "@/lib/utils";
import { getT } from "@/i18n/server";
import { msg } from "@/i18n/translate";
import { formatNumber, formatShortDate } from "@/lib/datetime";
import { MEDIA } from "@/config/media";
import { LogoMark } from "@/components/layout/logo";

const LEAD = msg("Every hackathon, CPC, bizcomp, quiz and olympiad in Bangladesh, on one page. Find it, save it, and never miss a deadline again.");

/** The kinds of events the hero can ask about. "" means every event. */
const ASKS = [
  { slug: "", word: msg("Event"), chip: msg("Anything") },
  { slug: "hackathon", word: msg("Hackathon"), chip: msg("Hackathons") },
  { slug: "programming-contest", word: msg("CPC"), chip: msg("CPCs") },
  { slug: "business-competition", word: msg("Bizcomp"), chip: msg("Bizcomps") },
  { slug: "quiz", word: msg("Quiz"), chip: msg("Quizzes") },
  { slug: "olympiad", word: msg("Olympiad"), chip: msg("Olympiads") },
  { slug: "science-fair", word: msg("Science fair"), chip: msg("Science fairs") },
];

export default async function HomePage() {
  const { t } = await getT();
  return (
    <>
      {/* 1. The question, in koi red. */}
      <section data-header-tone="koi" className="relative overflow-hidden bg-koi-field text-koi-field-ink">
        <Container className="relative grid gap-x-10 pb-14 pt-8 sm:pt-12 lg:grid-cols-12 lg:pb-20 lg:pt-14">
          <div className="enter lg:col-span-8">
            <Suspense fallback={<HeroFallback />}>
              <HeroLive />
            </Suspense>
          </div>
          <div className="relative mt-10 flex flex-col lg:col-span-4 lg:mt-0">
            <div className="hidden lg:block">
              <Suspense fallback={<LogoMark variant="tile" className="swim ml-auto size-56 rotate-6" />}>
                <NextUpTickets />
              </Suspense>
            </div>
            <div className="mt-auto lg:pt-10">
              <p className="hidden text-xl font-medium leading-snug lg:block">{t(LEAD)}</p>
              <div className="hidden lg:block">
                <HeroSearch />
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* 2. What is on soon. */}
      <section className="py-20 sm:py-28">
        <Container>
          <SectionTitle title="Happening soon" href="/events" linkLabel="Browse all events" />
          <Suspense fallback={<EventGridSkeleton count={6} />}>
            <UpcomingEvents />
          </Suspense>
        </Container>
      </section>

      {/* 3. Deadlines, as a poster list on pond green. */}
      <Suspense fallback={null}>
        <ClosingSoon />
      </Suspense>

      {/* 4. Every kind of event, as a wall of words on gold. */}
      <section data-header-tone="gold" className="bg-gold py-20 text-gold-ink sm:py-28">
        <Container>
          <div className="rise grid gap-8 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <h2 className="font-display text-[3.5rem] sm:text-[5rem]">{t("Pick your arena")}</h2>
              <p className="mt-4 max-w-sm text-lg">{t("From coding marathons to debate tournaments. Tap one to see what is coming up.")}</p>
            </div>
            <div className="lg:col-span-8">
              <Suspense fallback={<Skeleton className="h-72 bg-black/10" />}>
                <CategoryWall />
              </Suspense>
              <Link href="/categories" className="mt-8 inline-flex items-center gap-1.5 text-lg font-bold underline decoration-2 underline-offset-4 hover:text-brand-700">
                {t("All categories")} <ArrowRight className="size-4" aria-hidden />
              </Link>
            </div>
          </div>
        </Container>
      </section>

      <Suspense fallback={null}>
        <Trending />
      </Suspense>

      {/* 5. For organizers: the real thing, then what we give you. */}
      <OrganizerShowcase />
      <HowItWorks />
    </>
  );
}

async function HeroSearch() {
  const { t } = await getT();
  return (
              <Form action="/events" className="mt-6 flex flex-col gap-2 sm:flex-row lg:flex-col">
                <label className="relative flex-1">
                  <span className="sr-only">{t("Search events")}</span>
                  <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted" aria-hidden />
                  <input
                    name="q"
                    type="search"
                    placeholder={t("Try “hackathon”, “math olympiad” or “Dhaka”")}
                    className="block h-14 w-full rounded-full border-2 border-transparent bg-white pl-12 pr-4 text-base text-[#0e1a16] placeholder:text-[#4a5a54] focus:border-[#0e1a16] focus:outline-none"
                    maxLength={100}
                  />
                </label>
                <button type="submit" className={buttonClass("ink", "lg")}>
                  {t("Find events")}
                </button>
              </Form>
  );
}

function HeroFallback() {
  return (
    <h1 className="font-display text-[22vw] leading-[0.84] sm:text-[17vw] lg:text-[clamp(7rem,13.2vw,14.5rem)]">
      <span className="block text-white">Event</span>{" "}
      <span className="block">koi?!</span>
    </h1>
  );
}

async function HeroLive() {
  await connection();
  const { t, lang } = await getT();
  const [cats, counts, nexts] = await Promise.all([
    listActiveCategories(),
    platformCounts(),
    Promise.all(ASKS.map((a) => listUpcoming({ limit: 1, ...(a.slug ? { category: a.slug } : {}) }))),
  ]);
  const countFor = (slug: string) => (slug ? (cats.find((c) => c.slug === slug)?.eventCount ?? 0) : counts.upcoming);
  const words: HeroWord[] = ASKS.map((a, i) => {
    const n = nexts[i][0];
    const count = countFor(a.slug);
    return {
      ...a,
      count,
      countText: t("{count} coming up.", { count: formatNumber(count, lang) }),
      next: n
        ? { title: n.title, slug: n.slug, when: formatShortDate(n.startAt, lang), where: n.mode === "online" ? t("Online") : n.city || n.venue }
        : null,
    };
  });
  return (
    <HeroAsk
      words={words}
      lead={
        <>
          <p className="text-lg font-medium leading-snug">{t(LEAD)}</p>
          <HeroSearch />
        </>
      }
    />
  );
}

async function SectionTitle({ title, href, linkLabel, className }: { title: string; href: string; linkLabel: string; className?: string }) {
  const { t } = await getT();
  return (
    <div className={cn("mb-10 flex flex-wrap items-end justify-between gap-x-6 gap-y-3", className)}>
      <h2 className="font-display text-[3.25rem] text-ink sm:text-[5rem]">{t(title)}</h2>
      <Link href={href} className="inline-flex items-center gap-1.5 pb-2 font-bold text-ink underline decoration-brand-500 decoration-2 underline-offset-[6px] hover:decoration-ink">
        {t(linkLabel)} <ArrowRight className="size-4" aria-hidden />
      </Link>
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
      <div className="flex flex-col items-start gap-4 rounded-card bg-surface p-8 sm:flex-row sm:items-center sm:justify-between sm:p-10">
        <div>
          <p className="text-2xl font-bold text-ink">{t("No upcoming events yet")}</p>
          <p className="mt-1 text-muted">{t("Organizing something? Be the first to post it.")}</p>
        </div>
        <ButtonLink href="/signup?role=organizer" variant="koi" size="lg">
          Post an event
        </ButtonLink>
      </div>
    );
  }
  return <EventGrid events={events} categories={map} now={new Date()} />;
}

async function ClosingSoon() {
  await connection();
  const { t, lang } = await getT();
  const events = await listUpcoming({ limit: 5, sort: "deadline" });
  if (!events.length) return null;
  const now = new Date();
  return (
    <section className="overflow-hidden bg-night py-20 text-white sm:py-28">
      <Container>
        <div className="rise mb-10 flex items-end justify-between gap-6">
          <div>
            <h2 className="font-display text-[3.25rem] sm:text-[5rem]">{t("Last call")}</h2>
            <p className="mt-3 max-w-md text-lg text-night-muted">{t("Registration closes soon for these. Blink and you miss them.")}</p>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/koi-feeding-640.webp"
            width={640}
            height={426}
            alt={t(MEDIA.koiFeeding.alt)}
            loading="lazy"
            className="drift hidden aspect-square w-48 shrink-0 rotate-6 rounded-full object-cover sm:block lg:w-64"
          />
        </div>
        <ul className="space-y-3">
          {events.map((e) => {
            const left = countdown(e.registrationDeadline!, now);
            const where = e.mode === "online" ? t("Online") : e.city || e.venue;
            return (
              <li key={e.id}>
                <Link
                  href={`/events/${e.slug}`}
                  className="group grid grid-cols-[4.5rem_1fr] items-center gap-x-5 gap-y-1 rounded-card bg-night-2 px-5 py-4 transition-colors hover:bg-[#1c5a4b] sm:grid-cols-[6rem_1fr_auto] sm:px-6"
                >
                  <span className="row-span-2 flex flex-col items-center justify-center rounded-2xl bg-gold px-2 py-2 text-gold-ink sm:row-span-1">
                    <span className="tabular font-display text-[2.4rem] sm:text-[2.75rem]">{formatNumber(left.n, lang)}</span>
                    <span className="-mt-0.5 text-xs font-bold">{t(left.unit === "days" ? (left.n === 1 ? "day left" : "days left") : left.n === 1 ? "hour left" : "hours left")}</span>
                  </span>
                  <span className="min-w-0">
                    <span className="line-clamp-2 text-xl font-bold leading-snug sm:text-2xl">{e.title}</span>
                    <span className="mt-1 block text-night-muted">
                      {[e.organizer.organization || e.organizer.name, where].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                  <span className="col-start-2 text-sm font-semibold text-gold sm:col-start-auto sm:text-right sm:text-base">
                    {t("Register by {date}", { date: formatShortDate(e.registrationDeadline, lang) })}
                    <ArrowUpRight className="ml-1 inline size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        <Link href="/events?sort=deadline" className="mt-8 inline-flex items-center gap-1.5 font-bold underline decoration-gold decoration-2 underline-offset-[6px] hover:text-gold">
          {t("See all deadlines")} <ArrowRight className="size-4" aria-hidden />
        </Link>
      </Container>
    </section>
  );
}

/** Whole days left (or hours, on the last day), rounded up so "closes tonight" never shows 0. */
function countdown(deadline: Date, now: Date): { n: number; unit: "days" | "hours" } {
  const ms = Math.max(0, deadline.getTime() - now.getTime());
  if (ms < 86400_000) return { n: Math.max(1, Math.ceil(ms / 3600_000)), unit: "hours" };
  return { n: Math.ceil(ms / 86400_000), unit: "days" };
}

/** The hero's right side on wide screens: the next deadlines as a little stack of tickets. */
async function NextUpTickets() {
  await connection();
  const { t, lang } = await getT();
  const events = await listUpcoming({ limit: 3, sort: "deadline" });
  if (!events.length) return <LogoMark variant="tile" className="swim ml-auto size-56 rotate-6" />;
  const now = new Date();
  const tilt = ["-rotate-3", "rotate-2", "-rotate-1"];
  return (
    <div>
      <p className="mb-3 text-right font-semibold">{t("Closing next")}</p>
      <ul className="space-y-2">
        {events.map((e, i) => {
          const left = countdown(e.registrationDeadline!, now);
          return (
            <li key={e.id} className={cn("relative transition-transform duration-300 hover:z-10 hover:rotate-0 hover:scale-[1.03]", tilt[i])} style={{ zIndex: 3 - i }}>
              <Link href={`/events/${e.slug}`} className="block rounded-2xl bg-[#fbfaf6] p-4 text-[#0e1a16]">
                <span className="flex items-start justify-between gap-3">
                  <span className="line-clamp-2 font-bold leading-snug">{e.title}</span>
                  <span className="tabular shrink-0 rounded-full bg-[#ffc83d] px-2.5 py-0.5 text-sm font-bold">
                    {t(left.unit === "days" ? "{n}d left" : "{n}h left", { n: formatNumber(left.n, lang) })}
                  </span>
                </span>
                <span className="mt-1 block text-sm text-[#4a5a54]">
                  {formatShortDate(e.startAt, lang)} · {e.mode === "online" ? t("Online") : e.city || e.venue}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

async function CategoryWall() {
  await connection();
  const { t, lang } = await getT();
  const cats = (await listActiveCategories()).filter((c) => c.slug !== "other");
  return (
    <ul className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
      {cats.map((c) => (
        <li key={c.slug}>
          <Link href={`/events?category=${c.slug}`} className="group inline-flex items-start gap-1 transition-colors hover:text-brand-700">
            <span className="font-display text-[2.4rem] sm:text-[3.25rem]">{t(c.name)}</span>
            <span className="tabular mt-1 text-sm font-bold" aria-label={t("{count} upcoming", { count: formatNumber(c.eventCount ?? 0, lang) })}>
              {formatNumber(c.eventCount ?? 0, lang)}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

async function Trending() {
  await connection();
  const [events, cats] = await Promise.all([listUpcoming({ limit: 3, sort: "trending" }), listActiveCategories()]);
  if (!events.length) return null;
  const map = new Map(cats.map((c) => [c.slug, c]));
  return (
    <section className="py-20 sm:py-28">
      <Container>
        <SectionTitle title="Trending this week" href="/events?sort=trending" linkLabel="See what's trending" />
        <EventGrid events={events} categories={map} now={new Date()} />
      </Container>
    </section>
  );
}

const SLIPS = [
  { title: msg("The event page"), lines: [msg("Dates and deadline countdown"), msg("Prizes, rules, schedule"), msg("Venue with a map link"), msg("Add to calendar")], h: "h-[34svh]", tilt: "-rotate-2" },
  { title: msg("The share link"), lines: [msg("Rich preview on Facebook"), msg("Messenger and WhatsApp too"), msg("Tagged so you see where people came from")], h: "h-[28svh]", tilt: "" },
  { title: msg("The Q&A inbox"), lines: [msg("Every question in one place"), msg("Answer once, publish it"), msg("Nobody asks twice")], h: "h-[40svh]", tilt: "rotate-1" },
  { title: msg("The numbers"), lines: [msg("Views per day"), msg("Saves"), msg("Registration clicks"), msg("Where visitors came from")], h: "h-[31svh]", tilt: "" },
  { title: msg("Sponsor inquiries"), lines: [msg("Companies reach you from the page"), msg("Track each one to a yes")], h: "h-[37svh]", tilt: "-rotate-1" },
  { title: msg("Your registration"), lines: [msg("Keep your Google Form"), msg("or your own website"), msg("We send people to it")], h: "h-[29svh]", tilt: "" },
];

async function OrganizerShowcase() {
  const { t } = await getT();
  return (
    <section className="relative isolate flex min-h-[96svh] flex-col overflow-hidden bg-ink text-white">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/icpc-dhaka-2024-1920.webp"
        srcSet="/images/icpc-dhaka-2024-960.webp 960w, /images/icpc-dhaka-2024-1920.webp 1920w"
        sizes="100vw"
        width={1920}
        height={1440}
        alt={t(MEDIA.icpc.alt)}
        loading="lazy"
        className="drift absolute inset-0 -z-10 size-full object-cover"
      />
      <Container className="pt-20 sm:pt-28">
        <div className="rise max-w-xl rounded-card bg-[#0e1a16]/80 p-6 sm:p-8 lg:ml-[14%]">
          <h2 className="font-display text-[3.25rem] sm:text-[5rem]">{t("Run one of these?")}</h2>
          <p className="mt-4 text-xl leading-snug sm:text-2xl">
            {t("Big contests deserve better than a Facebook post that sinks in a day. Post it here and students can actually find it.")}
          </p>
          <ButtonLink href="/organizers" variant="koi" size="lg" className="mt-7">
            {t("See how it works")}
          </ButtonLink>
        </div>
      </Container>
      <div className="mt-auto pt-16">
        <ul className="flex items-end gap-3 px-4 sm:px-8" aria-label={t("What organizers get")}>
          {SLIPS.map((s, i) => (
            <li key={s.title} className={cn("min-w-0 flex-1 rounded-t-2xl bg-[#fbfaf6] p-4 text-[#0e1a16] sm:p-5", s.h, s.tilt, i >= 2 && "hidden sm:block", i >= 3 && "sm:hidden lg:block")}>
              <p className="font-bold">{t(s.title)}</p>
              <p aria-hidden className="mt-1 text-sm text-[#4a5a54]">
                - - - - - - - - - - - -
              </p>
              <ul className="mt-2 space-y-1 text-sm sm:text-base">
                {s.lines.map((l) => (
                  <li key={l}>{t(l)}</li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </div>
      <p className="sr-only">{t(MEDIA.icpc.title)}</p>
    </section>
  );
}

async function HowItWorks() {
  const { t } = await getT();
  const steps = [
    { line: msg("Post it in five minutes"), text: msg("Paste a Facebook link or your poster text and we fill in the form for you.") },
    { line: msg("Share one link"), text: msg("It looks good in every group chat, with the date and deadline right there.") },
    { line: msg("Answer questions once"), text: msg("Publish the good answers on the page and stop replying to the same message forty times.") },
    { line: msg("See what works"), text: msg("See views, saves and registration clicks for every event, day by day.") },
  ];
  return (
    <section className="py-20 sm:py-28">
      <Container className="grid gap-12 lg:grid-cols-12 lg:gap-10">
        <div className="rise lg:col-span-5">
          <h2 className="font-display text-[3rem] text-ink sm:text-[4rem]">{t("How posting works")}</h2>
          <p className="mt-4 max-w-md text-lg text-ink">{t("Free for clubs and societies, and quicker than designing the poster.")}</p>
          <div className="mt-10 grid max-w-md grid-cols-2 gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/math-olympiad-dhaka-640.webp" width={640} height={360} alt={t(MEDIA.mathOlympiad.alt)} loading="lazy" className="aspect-[4/5] w-full -rotate-3 rounded-card object-cover" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/rubik-cube-dhaka-640.webp" width={640} height={427} alt={t(MEDIA.rubik.alt)} loading="lazy" className="aspect-[4/5] w-full translate-y-5 rotate-2 rounded-card object-cover" />
          </div>
        </div>
        <ul className="grid content-start gap-4 sm:grid-cols-2 lg:col-span-7">
          {steps.map((s) => (
            <li key={s.line} className="rise rounded-card bg-surface p-6">
              <h3 className="text-xl font-bold text-ink">{t(s.line)}</h3>
              <p className="mt-2 text-ink">{t(s.text)}</p>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
