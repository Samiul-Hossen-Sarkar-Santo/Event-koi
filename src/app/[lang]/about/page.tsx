import type { Metadata } from "next";
import { Compass, ExternalLink, Globe, Mail, ShieldCheck, Sparkles } from "lucide-react";
import { getT } from "@/i18n/server";
import { Container } from "@/components/ui/misc";
import { Avatar } from "@/components/ui/avatar";
import { ButtonLink } from "@/components/ui/button";
import { siteConfig } from "@/config/site";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("About"), description: t("Why Event Koi exists, how it works, and who made it.") };
}

const COPY = {
  en: {
    title: "Every great event, in one place.",
    intro: (
      <>
        Event Koi (&ldquo;Event Koi?!&rdquo; means {siteConfig.nameMeaning}) started with a simple frustration: the best competitions and workshops are announced in scattered Facebook
        posts and group chats, and students hear about them after the deadline.
      </>
    ),
    values: [
      { icon: Compass, title: "Easy to discover", text: "Search and filter hackathons, CPCs, bizcomps, quizzes, olympiads, science fairs, debates and more by category, date and format." },
      { icon: Sparkles, title: "Simple for organizers", text: "Clubs post for free, keep their own registration form, answer questions in one inbox and see what is working." },
      { icon: ShieldCheck, title: "Safe and honest", text: "Clear rules, reporting on every listing, real moderators, and we collect only the personal data we need." },
    ],
    howTitle: "How Event Koi works",
    how: [
      "Organizers create a free account and post their event with dates, deadline, rules and a link to their own registration page.",
      "Students find events by searching or browsing categories, save the ones they like and ask the organizers questions.",
      "When someone clicks “Register”, they go straight to the organizer's form. Event Koi does not sell tickets or handle payments.",
      "Anyone can report a listing. Moderators review reports and remove events that break our guidelines.",
    ],
    browse: "Browse events",
    post: "Post your event",
    makerEyebrow: "Meet the maker",
    makerBio: (
      <>
        Hi, I&apos;m Santo. I designed and built Event Koi on my own, from the database to the last button. I&apos;m an {siteConfig.creator.role}, and I made this because I kept watching
        friends miss great events simply because nobody told them in time. If Event Koi helps you find your next hackathon or olympiad, that is exactly what it is for.
      </>
    ),
    makerCta: "Feedback, ideas or a bug? I would love to hear from you.",
    portfolio: "See my other work",
    contact: "Contact me",
  },
  bn: {
    title: "সব দারুণ ইভেন্ট, এক জায়গায়।",
    intro: (
      <>
        Event Koi (&ldquo;ইভেন্ট কই?!&rdquo;) শুরু হয়েছিল একটা সাধারণ বিরক্তি থেকে: সেরা প্রতিযোগিতা আর কর্মশালার খবর ছড়িয়ে থাকে নানা Facebook পোস্ট আর গ্রুপ চ্যাটে, আর শিক্ষার্থীরা
        জানতে পারে ডেডলাইন পেরিয়ে যাওয়ার পর।
      </>
    ),
    values: [
      { icon: Compass, title: "খুঁজে পাওয়া সহজ", text: "হ্যাকাথন, প্রোগ্রামিং কনটেস্ট, বিজকম্প, কুইজ, অলিম্পিয়াড, বিজ্ঞান মেলা, বিতর্কসহ আরও অনেক কিছু ক্যাটাগরি, তারিখ ও ধরন অনুযায়ী খুঁজুন।" },
      { icon: Sparkles, title: "আয়োজকদের জন্য সহজ", text: "ক্লাবগুলো বিনামূল্যে পোস্ট করে, নিজেদের নিবন্ধন ফর্মই রাখে, এক ইনবক্সে প্রশ্নের উত্তর দেয় এবং কী কাজ করছে তা দেখতে পায়।" },
      { icon: ShieldCheck, title: "নিরাপদ ও সৎ", text: "স্পষ্ট নিয়ম, প্রতিটি লিস্টিংয়ে রিপোর্টের সুযোগ, সত্যিকারের মডারেটর, এবং আমরা শুধু প্রয়োজনীয় ব্যক্তিগত তথ্যই রাখি।" },
    ],
    howTitle: "Event Koi কীভাবে কাজ করে",
    how: [
      "আয়োজকেরা বিনামূল্যে অ্যাকাউন্ট খুলে তারিখ, ডেডলাইন, নিয়ম আর নিজেদের নিবন্ধন পেজের লিংকসহ ইভেন্ট পোস্ট করেন।",
      "শিক্ষার্থীরা সার্চ বা ক্যাটাগরি দেখে ইভেন্ট খুঁজে নেয়, পছন্দেরগুলো সেভ করে এবং আয়োজকদের প্রশ্ন করে।",
      "কেউ “নিবন্ধন” চাপলে সরাসরি আয়োজকের ফর্মে চলে যায়। Event Koi টিকিট বিক্রি বা পেমেন্ট নেয় না।",
      "যে কেউ লিস্টিং রিপোর্ট করতে পারেন। মডারেটরেরা রিপোর্ট দেখে নির্দেশিকা ভঙ্গকারী ইভেন্ট সরিয়ে দেন।",
    ],
    browse: "ইভেন্ট দেখুন",
    post: "আপনার ইভেন্ট পোস্ট করুন",
    makerEyebrow: "নির্মাতার সঙ্গে পরিচয়",
    makerBio: (
      <>
        হাই, আমি সান্তো। ডেটাবেস থেকে শেষ বাটনটা পর্যন্ত Event Koi আমি একাই ডিজাইন ও তৈরি করেছি। আমি বাংলাদেশ ইউনিভার্সিটি অব প্রফেশনালস (BUP)-এ ইনফরমেশন অ্যান্ড কমিউনিকেশন
        ইঞ্জিনিয়ারিংয়ে এমএসসি করছি। বারবার দেখেছি বন্ধুরা দারুণ সব ইভেন্ট মিস করছে শুধু সময়মতো কেউ জানায়নি বলে, তাই এটা বানিয়েছি। Event Koi যদি আপনাকে পরের হ্যাকাথন বা অলিম্পিয়াড খুঁজে দেয়, এটা
        ঠিক সেজন্যই।
      </>
    ),
    makerCta: "মতামত, আইডিয়া বা কোনো সমস্যা? জানালে খুব খুশি হব।",
    portfolio: "আমার অন্যান্য কাজ দেখুন",
    contact: "যোগাযোগ করুন",
  },
} as const;

export default async function AboutPage() {
  const { lang } = await getT();
  const c = COPY[lang];
  const maker = siteConfig.creator;
  const socials = [
    { href: maker.links.github, label: "GitHub" },
    { href: maker.links.linkedin, label: "LinkedIn" },
    { href: maker.links.facebook, label: "Facebook" },
  ].filter((s) => s.href);
  return (
    <>
      <section className="border-b border-line bg-gradient-to-b from-brand-50 to-surface">
        <Container className="py-16">
          <h1 className="max-w-3xl text-4xl font-extrabold text-ink sm:text-5xl">{c.title}</h1>
          <p className="mt-5 max-w-2xl text-lg text-slate-600">{c.intro}</p>
        </Container>
      </section>
      <Container className="grid gap-10 py-14 md:grid-cols-3">
        {c.values.map((v) => (
          <div key={v.title}>
            <v.icon className="size-7 text-brand-700" aria-hidden />
            <h2 className="mt-3 text-lg font-bold text-ink">{v.title}</h2>
            <p className="mt-1 text-slate-600">{v.text}</p>
          </div>
        ))}
      </Container>
      <Container className="pb-14">
        <div className="rounded-2xl border border-line bg-surface p-8">
          <h2 className="text-2xl font-bold text-ink">{c.howTitle}</h2>
          <ol className="mt-4 list-decimal space-y-2 pl-5 text-slate-700">
            {c.how.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <div className="mt-6 flex flex-wrap gap-3">
            <ButtonLink href="/events">{c.browse}</ButtonLink>
            <ButtonLink href="/signup?role=organizer" variant="outline">
              {c.post}
            </ButtonLink>
          </div>
        </div>
      </Container>

      <Container className="pb-20">
        <section id="maker" className="scroll-mt-24 overflow-hidden rounded-2xl border border-line bg-surface">
          <div className="grid gap-8 p-8 md:grid-cols-[auto_1fr] md:items-start">
            <Avatar name={maker.name} size={96} className="text-3xl" />
            <div>
              <p className="text-sm font-semibold uppercase tracking-wider text-brand-700">{c.makerEyebrow}</p>
              <h2 className="mt-1 text-2xl font-extrabold text-ink sm:text-3xl">{maker.name}</h2>
              <p className="mt-1 text-sm text-slate-500">{lang === "bn" ? "নির্মাতা ও ডেভেলপার, Event Koi" : "Creator and developer, Event Koi"}</p>
              <p className="mt-4 max-w-2xl leading-relaxed text-slate-700">{c.makerBio}</p>
              <p className="mt-4 text-slate-700">{c.makerCta}</p>
              <div className="mt-5 flex flex-wrap gap-3">
                {maker.portfolio && (
                  <a href={maker.portfolio} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-hover">
                    <Globe className="size-4" aria-hidden /> {c.portfolio} <ExternalLink className="size-3.5" aria-hidden />
                  </a>
                )}
                <a
                  href={maker.links.email ? `mailto:${maker.links.email}` : "/contact"}
                  className="inline-flex h-10 items-center gap-2 rounded-lg border border-line bg-surface px-4 text-sm font-semibold text-ink hover:bg-slate-50"
                >
                  <Mail className="size-4" aria-hidden /> {c.contact}
                </a>
                {socials.map((s) => (
                  <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center rounded-lg border border-line bg-surface px-4 text-sm font-semibold text-ink hover:bg-slate-50">
                    {s.label}
                  </a>
                ))}
              </div>
            </div>
          </div>
        </section>
      </Container>
    </>
  );
}
