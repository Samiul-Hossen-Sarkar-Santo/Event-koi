import type { Metadata } from "next";
import { Compass, ShieldCheck, Sparkles } from "lucide-react";
import { Container } from "@/components/ui/misc";
import { ButtonLink } from "@/components/ui/button";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = { title: "About", description: "Why Event Koi exists and how it works." };

export default function AboutPage() {
  return (
    <>
      <section className="border-b border-line bg-gradient-to-b from-brand-50 to-white">
        <Container className="py-16">
          <h1 className="max-w-3xl text-4xl font-extrabold text-ink sm:text-5xl">Every great event, in one place.</h1>
          <p className="mt-5 max-w-2xl text-lg text-slate-600">
            Event Koi (&ldquo;Event Koi?!&rdquo; means {siteConfig.nameMeaning}) started with a simple frustration: the best competitions and workshops are announced in scattered Facebook
            posts and group chats, and students hear about them after the deadline.
          </p>
        </Container>
      </section>
      <Container className="grid gap-10 py-14 md:grid-cols-3">
        {[
          { icon: Compass, title: "Easy to discover", text: "Search and filter hackathons, CPCs, bizcomps, quizzes, olympiads, science fairs, debates and more by category, date and format." },
          { icon: Sparkles, title: "Simple for organizers", text: "Clubs post for free, keep their own registration form, answer questions in one inbox and see what is working." },
          { icon: ShieldCheck, title: "Safe and honest", text: "Clear rules, reporting on every listing, real moderators, and we collect only the personal data we need." },
        ].map((v) => (
          <div key={v.title}>
            <v.icon className="size-7 text-brand-700" aria-hidden />
            <h2 className="mt-3 text-lg font-bold text-ink">{v.title}</h2>
            <p className="mt-1 text-slate-600">{v.text}</p>
          </div>
        ))}
      </Container>
      <Container className="pb-16">
        <div className="rounded-2xl border border-line bg-white p-8">
          <h2 className="text-2xl font-bold text-ink">How Event Koi works</h2>
          <ol className="mt-4 list-decimal space-y-2 pl-5 text-slate-700">
            <li>Organizers create a free account and post their event with dates, deadline, rules and a link to their own registration page.</li>
            <li>Students find events by searching or browsing categories, save the ones they like and ask the organizers questions.</li>
            <li>When someone clicks &ldquo;Register&rdquo;, they go straight to the organizer&apos;s form. Event Koi does not sell tickets or handle payments.</li>
            <li>Anyone can report a listing. Moderators review reports and remove events that break our guidelines.</li>
          </ol>
          <div className="mt-6 flex flex-wrap gap-3">
            <ButtonLink href="/events">Browse events</ButtonLink>
            <ButtonLink href="/signup?role=organizer" variant="outline">
              Post your event
            </ButtonLink>
          </div>
        </div>
      </Container>
    </>
  );
}
