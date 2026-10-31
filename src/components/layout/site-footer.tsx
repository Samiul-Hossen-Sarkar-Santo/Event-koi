import Link from "next/link";
import { Heart } from "lucide-react";
import { Logo } from "./logo";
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
    <footer className="mt-auto border-t border-line bg-surface">
      <Container className="py-12">
        <div className="grid gap-10 md:grid-cols-[1.4fr_repeat(4,1fr)]">
          <div>
            <Logo label={t("Event Koi home")} />
            <p className="mt-3 max-w-xs text-sm text-slate-600">{t(siteConfig.description)}</p>
          </div>
          {COLUMNS.map((col) => (
            <div key={col.title}>
              <h2 className="text-sm font-semibold text-ink">{t(col.title)}</h2>
              <ul className="mt-3 space-y-2">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="text-sm text-slate-600 hover:text-brand-700">
                      {t(l.label)}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-10 flex flex-col gap-2 border-t border-line pt-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>{t("Event Koi lists events run by independent organizers. We do not run, sell tickets for, or guarantee these events.")}</p>
          <p className="flex shrink-0 items-center gap-1">
            {lang === "bn" ? (
              <>
                <Heart className="size-3.5 fill-brand-600 text-brand-600" aria-label="ভালোবাসা" /> দিয়ে বানিয়েছেন <MakerLink>সান্তো</MakerLink>
              </>
            ) : (
              <>
                Made with <Heart className="size-3.5 fill-brand-600 text-brand-600" aria-label="love" /> by <MakerLink>{siteConfig.creator.shortName}</MakerLink>
              </>
            )}
          </p>
        </div>
      </Container>
    </footer>
  );
}

function MakerLink({ children }: { children: React.ReactNode }) {
  return (
    <Link href="/about#maker" className="font-semibold text-slate-700 underline-offset-2 hover:text-brand-700 hover:underline">
      {children}
    </Link>
  );
}
