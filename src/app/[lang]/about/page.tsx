import type { Metadata } from "next";
import { ExternalLink, Globe, Mail } from "lucide-react";
import { getT } from "@/i18n/server";
import { Container } from "@/components/ui/misc";
import { ButtonLink } from "@/components/ui/button";
import { LogoMark } from "@/components/layout/logo";
import { siteConfig } from "@/config/site";
import { MEDIA, MEDIA_CREDITS } from "@/config/media";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("About"), description: t("Why Event Koi exists, how it works, and who made it.") };
}

const COPY = {
  en: {
    title: "Event Koi?!",
    intro: (
      <>
        <strong>Koi</strong> (কই) is Bangla for <em>where</em>. It is also a fish. So the name is the question every student has typed into a group chat at midnight: where’s the event?!
      </>
    ),
    story: (
      <>
        I asked that question a lot myself, and I was extremely frustrated that there was no organized way to keep up with hackathons, contests and olympiads. Because of that, I missed out on loads
        of opportunities. So I took it upon myself to make sure my juniors never have to go through the same thing.<span className="mt-2 block font-display text-2xl">Santo</span>
      </>
    ),
    logoTitle: "A koi asking a question",
    logoText:
      "Our logo is a koi curled into a question mark, chasing the dot. The dot is the event. The koi is you, a little late, swimming hard. We would like it to be a little less late.",
    valuesTitle: "What we care about",
    values: [
      { title: "Easy to find", text: "Search and filter hackathons, CPCs, bizcomps, quizzes, olympiads, science fairs, debates and more by category, date and format." },
      { title: "Simple for organizers", text: "Clubs post for free, keep their own registration form, answer questions in one inbox and see what is working." },
      { title: "Safe and honest", text: "Clear rules, a report button on every listing, real moderators, and we collect only the personal data we need." },
    ],
    howTitle: "How it works",
    how: [
      "Organizers make a free account and post their event with dates, deadline, rules and a link to their own registration page.",
      "Students find events by searching or browsing categories, save the ones they like and ask the organizers questions.",
      "Clicking “Register” takes you straight to the organizer’s form. Event Koi does not sell tickets or handle payments.",
      "Anyone can report a listing. Moderators check reports and remove events that break our guidelines.",
    ],
    browse: "Browse events",
    post: "Post your event",
    makerTitle: "Meet the maker",
    makerPhotoAlt: "Santo in a suit, crouching playfully with a graduation cap balanced on his head",
    makerRole: "Creator and developer, Event Koi",
    makerBio: (
      <>
        Hi, I&apos;m Santo. I designed and built Event Koi on my own, from the database to the last button. I&apos;m an {siteConfig.creator.role}, and I made this because I kept watching
        friends miss great events simply because nobody told them in time. If Event Koi helps you find your next hackathon or olympiad, that is exactly what it is for.
      </>
    ),
    makerCta: "Feedback, ideas or a bug? I would love to hear from you.",
    portfolio: "See my other work",
    contact: "Say hello",
    creditsTitle: "Photo credits",
    creditsIntro: "The photographs and footage on this site are openly licensed and come from Wikimedia Commons. They show real student contests in Bangladesh, and a lot of koi.",
  },
  bn: {
    title: "ইভেন্ট কই?!",
    intro: (
      <>
        <strong>কই</strong> মানে <em>কোথায়</em>। আবার কই একটা মাছও। তাই নামটাই হলো সেই প্রশ্ন, যেটা প্রায় সবাই কোনো না কোনো মাঝরাতে গ্রুপ চ্যাটে লিখেছে: ইভেন্টটা কই?!
      </>
    ),
    story: (
      <>
        প্রশ্নটা আমি নিজেও বহুবার করেছি, আর ভীষণ বিরক্ত লাগত যে হ্যাকাথন, কনটেস্ট, অলিম্পিয়াডের খবর রাখার কোনো গোছানো ব্যবস্থাই নেই। এই কারণে কত যে সুযোগ হাতছাড়া হয়েছে! তাই ঠিক করলাম, আমার জুনিয়রদের যেন
        একই ঝামেলায় পড়তে না হয়, সেই দায়িত্বটা আমিই নেব।<span className="mt-2 block font-display text-2xl">সান্তো</span>
      </>
    ),
    logoTitle: "প্রশ্ন করা একটা কই মাছ",
    logoText: "আমাদের লোগোটা একটা কই মাছ, প্রশ্নবোধক চিহ্নের মতো বেঁকে বিন্দুটার পিছু নিয়েছে। বিন্দুটা হলো ইভেন্ট। আর মাছটা তুমি, একটু দেরিতে, প্রাণপণে সাঁতরাচ্ছ। আমরা চাই সেই দেরিটা আর না হোক।",
    valuesTitle: "আমাদের কাছে যা জরুরি",
    values: [
      { title: "খুঁজে পাওয়া সহজ", text: "হ্যাকাথন, সিপিসি, বিজকম্প, কুইজ, অলিম্পিয়াড, বিজ্ঞান মেলা, বিতর্ক, সব ক্যাটাগরি, তারিখ আর ধরন ধরে খুঁজে নাও।" },
      { title: "আয়োজকদের জন্য ঝামেলাহীন", text: "ক্লাবগুলো ফ্রিতে পোস্ট করে, নিজেদের রেজিস্ট্রেশন ফর্মই রাখে, এক ইনবক্সে প্রশ্নের উত্তর দেয়, আর দেখে কোনটা কাজ করছে।" },
      { title: "নিরাপদ, সৎ", text: "পরিষ্কার নিয়ম, প্রতিটা ইভেন্টে রিপোর্ট বাটন, সত্যিকারের মডারেটর। আর তোমার যতটুকু তথ্য না হলেই নয়, শুধু ততটুকুই রাখি।" },
    ],
    howTitle: "যেভাবে চলে",
    how: [
      "আয়োজকেরা ফ্রিতে অ্যাকাউন্ট খুলে তারিখ, ডেডলাইন, নিয়মকানুন আর নিজেদের রেজিস্ট্রেশন পেজের লিংক দিয়ে ইভেন্ট পোস্ট করেন।",
      "তুমি সার্চ করে বা ক্যাটাগরি ঘুরে ইভেন্ট খুঁজে নাও, পছন্দেরগুলো সেভ করো, আর কিছু জানার থাকলে আয়োজকদের জিজ্ঞেস করো।",
      "“রেজিস্টার” চাপলে সোজা আয়োজকের ফর্মে চলে যাবে। Event Koi টিকিট বেচে না, টাকাপয়সাও নেয় না।",
      "যে কেউ কোনো ইভেন্ট রিপোর্ট করতে পারে। মডারেটররা রিপোর্ট দেখে নিয়ম ভাঙা ইভেন্ট সরিয়ে দেন।",
    ],
    browse: "ইভেন্ট দেখো",
    post: "তোমার ইভেন্ট পোস্ট করো",
    makerTitle: "যে বানিয়েছে",
    makerPhotoAlt: "স্যুট পরে মাথায় গ্র্যাজুয়েশন ক্যাপ নিয়ে মজার ভঙ্গিতে বসে আছে সান্তো",
    makerRole: "নির্মাতা ও ডেভেলপার, Event Koi",
    makerBio: (
      <>
        হাই, আমি সান্তো। ডেটাবেস থেকে শুরু করে শেষ বাটনটা পর্যন্ত Event Koi আমি একাই ডিজাইন করেছি, বানিয়েছি। বাংলাদেশ ইউনিভার্সিটি অব প্রফেশনালস (BUP)-এ ইনফরমেশন অ্যান্ড কমিউনিকেশন
        ইঞ্জিনিয়ারিংয়ে এমএসসি করছি। বারবার দেখেছি বন্ধুরা দারুণ সব ইভেন্ট মিস করে ফেলছে, শুধু সময়মতো কেউ জানায়নি বলে। তাই এটা বানানো। Event Koi যদি তোমাকে পরের হ্যাকাথন বা অলিম্পিয়াডটা খুঁজে দেয়,
        তাহলেই কাজ হয়ে গেল।
      </>
    ),
    makerCta: "মতামত, নতুন আইডিয়া, নাকি কোনো বাগ পেয়েছ? জানালে সত্যিই খুশি হব।",
    portfolio: "আমার আরও কাজ",
    contact: "হ্যালো বলো",
    creditsTitle: "ছবির কৃতজ্ঞতা",
    creditsIntro: "এই সাইটের ছবি আর ভিডিওগুলো উন্মুক্ত লাইসেন্সের, Wikimedia Commons থেকে নেওয়া। এগুলোতে আছে বাংলাদেশের সত্যিকারের ছাত্রছাত্রীদের প্রতিযোগিতা, আর প্রচুর কই মাছ।",
  },
} as const;

export default async function AboutPage() {
  const { lang, t } = await getT();
  const c = COPY[lang];
  const maker = siteConfig.creator;
  const socials = [
    { href: maker.links.github, label: "GitHub" },
    { href: maker.links.linkedin, label: "LinkedIn" },
    { href: maker.links.facebook, label: "Facebook" },
  ].filter((s) => s.href);
  return (
    <>
      <section data-header-tone="koi" className="overflow-hidden bg-koi-field text-koi-field-ink">
        <Container className="grid items-end gap-10 pb-16 pt-12 sm:pb-24 sm:pt-16 lg:grid-cols-12">
          <div className="enter lg:col-span-8">
            <h1 className="font-display text-[3.5rem] sm:text-[6.5rem]">{c.title}</h1>
            <p className="mt-6 max-w-2xl text-xl leading-snug">{c.intro}</p>
            <p className="mt-4 max-w-2xl text-lg leading-snug">{c.story}</p>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/koi-kohaku-640.webp"
            width={640}
            height={426}
            alt={t(MEDIA.koiKohaku.alt)}
            className="swim aspect-square w-2/3 max-w-sm justify-self-end rounded-full object-cover lg:col-span-4 lg:w-full"
          />
        </Container>
      </section>

      <section className="py-20 sm:py-28">
        <Container className="grid items-center gap-12 lg:grid-cols-12">
          <div className="rise flex justify-center lg:col-span-5">
            <LogoMark variant="plain" className="swim size-64 sm:size-80" />
          </div>
          <div className="rise lg:col-span-7">
            <h2 className="font-display text-[3rem] text-ink sm:text-[4.5rem]">{c.logoTitle}</h2>
            <p className="mt-5 max-w-xl text-xl leading-snug text-ink">{c.logoText}</p>
          </div>
        </Container>
      </section>

      <section className="bg-night py-20 text-white sm:py-28">
        <Container>
          <h2 className="font-display text-[3rem] sm:text-[4.5rem]">{c.valuesTitle}</h2>
          <ul className="mt-12 grid gap-x-10 gap-y-10 md:grid-cols-3">
            {c.values.map((v) => (
              <li key={v.title} className="rise">
                <p className="font-display text-[2.25rem] text-gold">{v.title}</p>
                <p className="mt-3 text-lg text-night-muted">{v.text}</p>
              </li>
            ))}
          </ul>
          <div className="mt-16 grid grid-cols-2 gap-4 sm:grid-cols-3">
            {[
              { src: "/images/icpc-dhaka-2024-960.webp", w: 960, h: 720, m: MEDIA.icpc, tilt: "-rotate-2" },
              { src: "/images/math-olympiad-dhaka-640.webp", w: 640, h: 360, m: MEDIA.mathOlympiad, tilt: "rotate-1" },
              { src: "/images/rubik-cube-dhaka-640.webp", w: 640, h: 427, m: MEDIA.rubik, tilt: "-rotate-1 hidden sm:block" },
            ].map((p) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={p.src} src={p.src} width={p.w} height={p.h} alt={t(p.m.alt)} loading="lazy" className={`aspect-[4/3] w-full rounded-card object-cover ${p.tilt}`} />
            ))}
          </div>
        </Container>
      </section>

      <section className="py-20 sm:py-28">
        <Container className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2 className="font-display text-[3rem] text-ink sm:text-[4.5rem]">{c.howTitle}</h2>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/events" size="lg">
                {c.browse}
              </ButtonLink>
              <ButtonLink href="/signup?role=organizer" variant="outline" size="lg">
                {c.post}
              </ButtonLink>
            </div>
          </div>
          <ol className="space-y-8 lg:col-span-8">
            {c.how.map((step) => (
              <li key={step} className="rise text-xl leading-snug text-ink sm:text-2xl">
                {step}
              </li>
            ))}
          </ol>
        </Container>
      </section>

      <Container className="pb-20 sm:pb-28">
        <section id="maker" className="scroll-mt-24 overflow-hidden rounded-card bg-gold text-gold-ink">
          <div className="grid gap-10 p-8 sm:p-12 md:grid-cols-[1fr_minmax(0,22rem)] md:items-center">
            <div className="md:order-1">
              <h2 className="font-display text-[3rem] sm:text-[4rem]">{c.makerTitle}</h2>
              <p className="mt-2 text-xl font-bold">{maker.name}</p>
              <p className="text-sm font-semibold">{c.makerRole}</p>
              <p className="mt-5 max-w-2xl text-lg leading-relaxed">{c.makerBio}</p>
              <p className="mt-4 text-lg">{c.makerCta}</p>
              <div className="mt-6 flex flex-wrap gap-3">
                {maker.portfolio && (
                  <a href={maker.portfolio} target="_blank" rel="noopener noreferrer" className="press inline-flex h-12 items-center gap-2 rounded-full bg-[#0e1a16] px-5 font-semibold text-white hover:bg-[#24352f]">
                    <Globe className="size-4" aria-hidden /> {c.portfolio} <ExternalLink className="size-3.5" aria-hidden />
                  </a>
                )}
                <a
                  href={maker.links.email ? `mailto:${maker.links.email}` : "/contact"}
                  className="press inline-flex h-12 items-center gap-2 rounded-full border-2 border-[#0e1a16]/30 px-5 font-semibold hover:border-[#0e1a16]"
                >
                  <Mail className="size-4" aria-hidden /> {c.contact}
                </a>
                {socials.map((s) => (
                  <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" className="press inline-flex h-12 items-center rounded-full border-2 border-[#0e1a16]/30 px-5 font-semibold hover:border-[#0e1a16]">
                    {s.label}
                  </a>
                ))}
              </div>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/santo.webp"
              width={900}
              height={1200}
              alt={c.makerPhotoAlt}
              loading="lazy"
              className="aspect-[3/4] w-full max-w-sm justify-self-center rounded-card object-cover md:order-2 md:rotate-2"
            />
          </div>
        </section>

        <section id="credits" className="mt-20 scroll-mt-24">
          <h2 className="font-display text-[2.5rem] text-ink sm:text-[3.25rem]">{c.creditsTitle}</h2>
          <p className="mt-3 max-w-2xl text-muted">{c.creditsIntro}</p>
          <ul className="mt-6 space-y-2 text-[0.9375rem]">
            {MEDIA_CREDITS.map((m) => (
              <li key={m.key}>
                <a href={m.page} target="_blank" rel="noopener noreferrer" className="font-semibold text-ink underline-offset-4 hover:underline">
                  {m.title}
                </a>{" "}
                <span className="text-muted">
                  · {m.creator} ·{" "}
                  <a href={m.licenseUrl} target="_blank" rel="noopener noreferrer" className="underline-offset-4 hover:underline">
                    {m.license}
                  </a>
                </span>
              </li>
            ))}
          </ul>
        </section>
      </Container>
    </>
  );
}
