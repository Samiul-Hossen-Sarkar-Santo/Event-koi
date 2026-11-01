import Link from "next/link";
import { Heart } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/misc";
import { siteConfig } from "@/config/site";
import { getT } from "@/i18n/server";
import { msg } from "@/i18n/translate";

const COLUMNS = [
  {
    title: msg("Discover"),
    links: [
      { href: "/events", label: msg("All events") },
      { href: "/events?when=this_week", label: msg("Happening this week") },
      { href: "/events?sort=deadline", label: msg("Deadlines closing soon") },
      { href: "/categories", label: msg("Categories") },
    ],
  },
  {
    title: msg("Organizers"),
    links: [
      { href: "/organizers", label: msg("Why Event Koi") },
      { href: "/signup?role=organizer", label: msg("Create an organizer account") },
      { href: "/guidelines", label: msg("Community guidelines") },
      { href: "/help#organizers", label: msg("Organizer help") },
    ],
  },
  {
    title: msg("Company"),
    links: [
      { href: "/about", label: msg("About") },
      { href: "/contact", label: msg("Contact") },
      { href: "/help", label: msg("Help centre") },
      { href: "/appeal", label: msg("Appeal a ban") },
    ],
  },
  {
    title: msg("Legal"),
    links: [
      { href: "/terms", label: msg("Terms of Service") },
      { href: "/privacy", label: msg("Privacy Policy") },
      { href: "/cookies", label: msg("Cookie Policy") },
      { href: "/copyright", label: msg("Copyright & takedowns") },
      { href: "/disclaimer", label: msg("Event disclaimer") },
    ],
  },
];

export async function SiteFooter() {
  const { t, lang } = await getT();
  return (
    <footer className="relative mt-auto overflow-hidden bg-night text-white">
      <Container className="pt-20 sm:pt-24">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="rise lg:col-span-5">
            <p className="font-display text-[3.4rem] text-white sm:text-[4.5rem]">
              {t("Got an event?")}
              <br />
              <span className="text-gold">{t("Let them find it.")}</span>
            </p>
            <p className="mt-5 max-w-md text-night-muted">{t("Posting is free for clubs, societies and organizers. It takes about five minutes.")}</p>
            <ButtonLink href="/signup?role=organizer" variant="koi" size="lg" className="mt-7">
              {t("Post your event")}
            </ButtonLink>
          </div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-4 lg:col-span-7 lg:pl-8">
            {COLUMNS.map((col) => (
              <div key={col.title}>
                <h2 className="text-sm font-bold text-gold">{t(col.title)}</h2>
                <ul className="mt-4 space-y-2.5">
                  {col.links.map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} className="text-base text-white/85 underline-offset-4 hover:text-white hover:underline">
                        {t(l.label)}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-20 flex flex-col gap-3 text-[0.8125rem] text-night-muted sm:flex-row sm:items-end sm:justify-between">
          <p className="max-w-xl">
            {t("Event Koi lists events run by independent organizers. We do not run, sell tickets for, or guarantee these events.")}{" "}
            <Link href="/about#credits" className="underline underline-offset-2 hover:text-white">
              {t("Photo credits")}
            </Link>
          </p>
          <p className="flex shrink-0 items-center gap-1">
            {lang === "bn" ? (
              <>
                <Heart className="size-3.5 fill-brand-500 text-brand-500" aria-label="ভালোবাসা" /> দিয়ে বানিয়েছে <MakerLink>সান্তো</MakerLink>
              </>
            ) : (
              <>
                Made with <Heart className="size-3.5 fill-brand-500 text-brand-500" aria-label="love" /> by <MakerLink>{siteConfig.creator.shortName}</MakerLink>
              </>
            )}
          </p>
        </div>
      </Container>
      {/* The name, too big for the screen, cut by the bottom edge. */}
      <div aria-hidden className="pointer-events-none mt-6 select-none overflow-hidden">
        <p className="font-display translate-y-[18%] whitespace-nowrap px-3 text-[26vw] leading-[0.8] text-white/95 sm:text-[24.5vw]">
          Event Koi<span className="text-brand-500">?!</span>
        </p>
      </div>
    </footer>
  );
}

function MakerLink({ children }: { children: React.ReactNode }) {
  return (
    <Link href="/about#maker" className="font-semibold text-white underline-offset-2 hover:underline">
      {children}
    </Link>
  );
}
