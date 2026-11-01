import type { Metadata } from "next";
import Link from "next/link";
import { getT } from "@/i18n/server";
import { msg } from "@/i18n/translate";
import { Container } from "@/components/ui/misc";
import { ButtonLink } from "@/components/ui/button";
import { MEDIA } from "@/config/media";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return {
    title: t("For organizers"),
    description: t("Post your hackathon, contest, quiz or fest on Event Koi for free and reach students across Bangladesh."),
  };
}

const FEATURES = [
  { title: msg("A proper event page"), text: msg("Dates, deadline countdown, venue with map link, prizes, rules, schedule, speakers, sponsors and FAQs, all on one clean, mobile-friendly page.") },
  { title: msg("Keep your own registration"), text: msg("Use your Google Form, Facebook event or website. We link to it and count how many people clicked through.") },
  { title: msg("Looks good when shared"), text: msg("Rich previews on Facebook, Messenger, WhatsApp and LinkedIn, plus an add-to-calendar button for participants.") },
  { title: msg("One Q&A inbox"), text: msg("Questions arrive in one place and by email. Publish good answers on the event page so others do not ask again.") },
  { title: msg("Sponsor inquiries"), text: msg("Companies can reach you from your event page. Track every inquiry from new to accepted.") },
  { title: msg("Simple analytics"), text: msg("Views, saves and registration clicks for every event, so you know what is working.") },
];

const TIPS = [
  msg("Write a one-line summary that says who it is for and what they win or learn."),
  msg("Set a registration deadline so it shows in “closing soon”."),
  msg("Add a landscape cover image (1200 × 630)."),
  msg("List eligibility, team size and fee clearly."),
  msg("Answer questions quickly and publish the useful ones."),
  msg("Share your Event Koi link in your Facebook posts and groups."),
];

export default async function OrganizersPage() {
  const { t } = await getT();
  return (
    <>
      <section className="relative isolate overflow-hidden bg-night text-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/icpc-dhaka-2024-1920.webp"
          srcSet="/images/icpc-dhaka-2024-960.webp 960w, /images/icpc-dhaka-2024-1920.webp 1920w"
          sizes="100vw"
          width={1920}
          height={1440}
          alt={t(MEDIA.icpc.alt)}
          className="absolute inset-0 -z-10 size-full object-cover opacity-35"
        />
        <Container className="enter pb-20 pt-16 sm:pb-28 sm:pt-24">
          <h1 className="font-display text-[2.6rem] sm:text-[4.5rem] lg:text-[6.5rem]">{t("Your event deserves a crowd.")}</h1>
          <p className="mt-6 max-w-2xl text-xl leading-snug">
            {t("Posting on Event Koi is free. It takes about five minutes and works alongside your Facebook page, not instead of it.")}
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <ButtonLink href="/signup?role=organizer" variant="koi" size="lg">
              Create an organizer account
            </ButtonLink>
            <ButtonLink href="/guidelines" size="lg" variant="outlineDark">
              Read the guidelines
            </ButtonLink>
          </div>
        </Container>
      </section>

      <section className="py-20 sm:py-28">
        <Container>
          <div className="flex items-end justify-between gap-6">
            <h2 className="font-display text-[3rem] text-ink sm:text-[4.5rem]">{t("What you get")}</h2>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/koi-feeding-640.webp" width={640} height={426} alt={t(MEDIA.koiFeeding.alt)} loading="lazy" className="drift aspect-square w-28 shrink-0 rotate-6 rounded-full object-cover sm:w-44" />
          </div>
          <ul className="mt-12 grid gap-x-12 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <li key={f.title} className="rise">
                <p className="font-display text-[2.25rem] text-brand-600">{t(f.title)}</p>
                <p className="mt-3 text-lg text-ink">{t(f.text)}</p>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section data-header-tone="gold" className="bg-gold py-20 text-gold-ink sm:py-28">
        <Container className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h2 className="font-display text-[3rem] sm:text-[4.5rem]">{t("Tips for a listing that fills up")}</h2>
            <p className="mt-4 max-w-sm text-lg">{t("Events with complete pages get more registrations.")}</p>
            <div className="mt-10 grid max-w-sm grid-cols-2 gap-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/math-olympiad-dhaka-640.webp" width={640} height={360} alt={t(MEDIA.mathOlympiad.alt)} loading="lazy" className="aspect-[4/5] w-full -rotate-3 rounded-card object-cover" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/rubik-cube-dhaka-640.webp" width={640} height={427} alt={t(MEDIA.rubik.alt)} loading="lazy" className="aspect-[4/5] w-full translate-y-6 rotate-2 rounded-card object-cover" />
            </div>
          </div>
          <ul className="space-y-6 lg:col-span-7">
            {TIPS.map((tip) => (
              <li key={tip} className="rise text-xl font-semibold leading-snug sm:text-2xl">
                {t(tip)}
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* The whole band is the button. */}
      <Link
        href="/signup?role=organizer"
        data-header-tone="koi"
        className="group relative block min-h-[60svh] overflow-hidden bg-koi-field text-koi-field-ink transition-colors duration-150 hover:bg-[#0e1a16] hover:text-koi-field focus-visible:bg-[#0e1a16] focus-visible:text-koi-field focus-visible:outline-none"
      >
        <Container className="flex items-start justify-between gap-6 pt-6">
          <span className="max-w-sm text-lg font-semibold">{t("Make a free organizer account and post your first event in about five minutes.")}</span>
          <svg viewBox="0 0 48 48" className="size-10 shrink-0 sm:size-12" aria-hidden>
            <path d="M12 36 36 12M16 12h20v20" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Container>
        <span className="font-display absolute bottom-4 left-4 whitespace-nowrap text-[30vw] leading-[0.8] sm:left-8 sm:text-[26vw]">{t("Post it")}</span>
      </Link>
    </>
  );
}
