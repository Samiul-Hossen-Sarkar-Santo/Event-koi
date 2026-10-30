import type { Metadata } from "next";
import { BarChart3, CalendarPlus, CheckCircle2, Handshake, Link2, MessageSquare, Share2 } from "lucide-react";
import { Container } from "@/components/ui/misc";
import { ButtonLink } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "For organizers",
  description: "Post your hackathon, contest, quiz or fest on Event Koi for free and reach students across Bangladesh.",
};

const FEATURES = [
  { icon: CalendarPlus, title: "A proper event page", text: "Dates, deadline countdown, venue with map link, prizes, rules, schedule, speakers, sponsors and FAQs, all on one clean, mobile-friendly page." },
  { icon: Link2, title: "Keep your own registration", text: "Use your Google Form, Facebook event or website. We link to it and count how many people clicked through." },
  { icon: Share2, title: "Looks good when shared", text: "Rich previews on Facebook, Messenger, WhatsApp and LinkedIn, plus an add-to-calendar button for participants." },
  { icon: MessageSquare, title: "One Q&A inbox", text: "Questions arrive in one place and by email. Publish good answers on the event page so others do not ask again." },
  { icon: Handshake, title: "Sponsor inquiries", text: "Companies can reach you from your event page. Track every inquiry from new to accepted." },
  { icon: BarChart3, title: "Simple analytics", text: "Views, saves and registration clicks for every event, so you know what is working." },
];

export default function OrganizersPage() {
  return (
    <>
      <section className="border-b border-line bg-slate-900 text-white">
        <Container className="py-16 sm:py-20">
          <p className="text-sm font-semibold uppercase tracking-wider text-brand-300">For clubs, societies and organizers</p>
          <h1 className="mt-3 max-w-3xl text-4xl font-extrabold sm:text-5xl">Get your event in front of the students who are looking for it.</h1>
          <p className="mt-5 max-w-2xl text-lg text-slate-300">Posting on Event Koi is free. It takes about five minutes and works alongside your Facebook page, not instead of it.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href="/signup?role=organizer" size="lg">
              Create an organizer account
            </ButtonLink>
            <ButtonLink href="/guidelines" size="lg" variant="outlineDark">
              Read the guidelines
            </ButtonLink>
          </div>
        </Container>
      </section>
      <Container className="grid gap-6 py-14 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((f) => (
          <div key={f.title} className="rounded-xl border border-line bg-white p-6">
            <f.icon className="size-6 text-brand-700" aria-hidden />
            <h2 className="mt-3 font-bold text-ink">{f.title}</h2>
            <p className="mt-1 text-sm text-slate-600">{f.text}</p>
          </div>
        ))}
      </Container>
      <Container className="pb-16">
        <div className="grid gap-8 rounded-2xl border border-line bg-white p-8 md:grid-cols-2">
          <div>
            <h2 className="text-2xl font-bold text-ink">Tips for a listing that fills up</h2>
            <p className="mt-2 text-slate-600">Events with complete pages get more registrations.</p>
          </div>
          <ul className="space-y-2.5">
            {[
              "Write a one-line summary that says who it is for and what they win or learn.",
              "Set a registration deadline so it shows in “closing soon”.",
              "Add a landscape cover image (1200 × 630).",
              "List eligibility, team size and fee clearly.",
              "Answer questions quickly and publish the useful ones.",
              "Share your Event Koi link in your Facebook posts and groups.",
            ].map((t) => (
              <li key={t} className="flex gap-2 text-slate-700">
                <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-600" aria-hidden />
                {t}
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </>
  );
}
