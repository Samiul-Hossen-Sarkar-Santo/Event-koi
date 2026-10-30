import type { Metadata } from "next";
import Link from "next/link";
import { ContentPage } from "@/components/layout/content-page";

export const metadata: Metadata = { title: "Help centre", description: "Answers to common questions about using Event Koi." };

const SECTIONS: { id: string; title: string; faqs: { q: string; a: React.ReactNode }[] }[] = [
  {
    id: "participants",
    title: "Finding and joining events",
    faqs: [
      { q: "Do I need an account?", a: "No. Anyone can browse events. An account lets you save events, ask organizers questions and get notified when they reply." },
      {
        q: "How do I register for an event?",
        a: "Press “Register now” on the event page. You go to the organizer's own registration page (often a Google Form). Event Koi does not take registrations or payments, so contact the organizer about anything to do with your registration.",
      },
      { q: "How do I add an event to my calendar?", a: "Use “Add to calendar” on the event page. It downloads a calendar file that works with Google Calendar, Apple Calendar and Outlook." },
      { q: "I paid a fee and the event was cancelled. Who refunds me?", a: "The organizer. Payments are made directly to organizers, so Event Koi cannot issue refunds. If you think a listing is a scam, report it so we can act." },
      { q: "What time zone are event times in?", a: "All times are Bangladesh time (GMT+6)." },
    ],
  },
  {
    id: "organizers",
    title: "Posting events",
    faqs: [
      {
        q: "How do I become an organizer?",
        a: (
          <>
            Choose “Post events” when you <Link href="/signup?role=organizer">sign up</Link>, or switch from <Link href="/dashboard/settings#organizer">Settings</Link>. Confirm your email
            address, then post.
          </>
        ),
      },
      { q: "Does it cost anything?", a: "No. Posting events is free." },
      { q: "Can I save a draft?", a: "Yes. Drafts are visible only to you until you publish them." },
      { q: "My category is not listed.", a: "Choose “Other” and suggest a new category on the event form. An admin reviews suggestions." },
      {
        q: "Why was my event suspended?",
        a: (
          <>
            A moderator found that it breaks our <Link href="/guidelines">Community Guidelines</Link>. You will see the reason on your event and in your notifications. Fix the problem
            and <Link href="/contact">contact us</Link> to request a review.
          </>
        ),
      },
    ],
  },
  {
    id: "account",
    title: "Account and privacy",
    faqs: [
      { q: "I did not get the confirmation email.", a: "Check your spam folder, then use “Resend link” in the banner at the top of the page." },
      { q: "I forgot my password.", a: <>Use <Link href="/forgot-password">Forgot password</Link> to get a reset link by email.</> },
      { q: "How do I download or delete my data?", a: <>Go to <Link href="/dashboard/settings">Settings</Link>, then “Your data”. You can download everything we store about you or permanently delete your account.</> },
      { q: "My account was suspended or banned.", a: <>If you think it was a mistake, <Link href="/appeal">submit an appeal</Link>.</> },
    ],
  },
  {
    id: "safety",
    title: "Safety and reporting",
    faqs: [
      { q: "How do I report a fake or harmful event?", a: "Use “Report this event” at the bottom of the event page. Reports are private; the organizer does not see who reported." },
      { q: "Someone is using my photo or logo.", a: <>Follow our <Link href="/copyright">copyright and takedown process</Link>.</> },
    ],
  },
];

export default function HelpPage() {
  return (
    <ContentPage title="Help centre" intro="Quick answers to the most common questions." toc={SECTIONS.map((s) => ({ id: s.id, label: s.title }))}>
      {SECTIONS.map((s) => (
        <section key={s.id}>
          <h2 id={s.id}>{s.title}</h2>
          {s.faqs.map((f) => (
            <div key={f.q}>
              <h3>{f.q}</h3>
              <p>{f.a}</p>
            </div>
          ))}
        </section>
      ))}
      <h2 id="contact">Still stuck?</h2>
      <p>
        <Link href="/contact">Send us a message</Link> and we will get back to you.
      </p>
    </ContentPage>
  );
}
