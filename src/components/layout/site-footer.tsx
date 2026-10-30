import Link from "next/link";
import { Logo } from "./logo";
import { Container } from "@/components/ui/misc";
import { siteConfig } from "@/config/site";

const COLUMNS = [
  {
    title: "Discover",
    links: [
      { href: "/events", label: "All events" },
      { href: "/events?when=this_week", label: "Happening this week" },
      { href: "/events?sort=deadline", label: "Deadlines closing soon" },
      { href: "/categories", label: "Categories" },
    ],
  },
  {
    title: "Organizers",
    links: [
      { href: "/organizers", label: "Why Event Koi" },
      { href: "/signup?role=organizer", label: "Create an organizer account" },
      { href: "/guidelines", label: "Community guidelines" },
      { href: "/help#organizers", label: "Organizer help" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/about", label: "About" },
      { href: "/contact", label: "Contact" },
      { href: "/help", label: "Help centre" },
      { href: "/appeal", label: "Appeal a ban" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/terms", label: "Terms of Service" },
      { href: "/privacy", label: "Privacy Policy" },
      { href: "/cookies", label: "Cookie Policy" },
      { href: "/copyright", label: "Copyright & takedowns" },
      { href: "/disclaimer", label: "Event disclaimer" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-line bg-white">
      <Container className="py-12">
        <div className="grid gap-10 md:grid-cols-[1.4fr_repeat(4,1fr)]">
          <div>
            <Logo />
            <p className="mt-3 max-w-xs text-sm text-slate-600">{siteConfig.description}</p>
          </div>
          {COLUMNS.map((col) => (
            <div key={col.title}>
              <h2 className="text-sm font-semibold text-ink">{col.title}</h2>
              <ul className="mt-3 space-y-2">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="text-sm text-slate-600 hover:text-brand-700">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-10 flex flex-col gap-2 border-t border-line pt-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>Event Koi lists events run by independent organizers. We do not run, sell tickets for, or guarantee these events.</p>
          <p>Made in Bangladesh</p>
        </div>
      </Container>
    </footer>
  );
}
