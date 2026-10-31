import type { Metadata } from "next";
import { getT } from "@/i18n/server";
import Link from "next/link";
import { ContentPage } from "@/components/layout/content-page";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Help centre"), description: t("Answers to common questions about using Event Koi.") };
}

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
      {
        q: "How do I delete an event?",
        a: "Open the event's edit page and use “Request deletion” with a short reason. An admin reviews it and you get a notification with the decision. Deleting always needs an admin, because people may have registered or paid.",
      },
      {
        q: "Can I unpublish an event?",
        a: "Yes, by yourself within 24 hours of first publishing it (“Unpublish” on the edit page). After that, use “Unpublish or delete this event” at the bottom of the edit page and an admin will review it. You can always edit the details.",
      },
      { q: "My category is not listed.", a: "Choose “Other” and suggest a new category on the event form. An admin reviews suggestions." },
      { q: "Can I copy an event from somewhere else?", a: "Yes. On the new event page, use “Import from Facebook or another page” with a link, or paste the event's text. The form is filled in for you; check every field before publishing." },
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
      {
        q: "How do I download or delete my data?",
        a: (
          <>
            Go to <Link href="/dashboard/settings">Settings</Link>, then “Your data”. You can download everything we store about you or delete your account. If you have posted
            events, an admin reviews the deletion first so that people who registered are protected.
          </>
        ),
      },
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

const SECTIONS_BN: typeof SECTIONS = [
  {
    id: "participants",
    title: "ইভেন্ট খোঁজা ও অংশ নেওয়া",
    faqs: [
      { q: "অ্যাকাউন্ট লাগবে কি?", a: "না। যে কেউ ইভেন্ট দেখতে পারেন। অ্যাকাউন্ট থাকলে ইভেন্ট সেভ করা, আয়োজকদের প্রশ্ন করা এবং তাঁরা উত্তর দিলে নোটিফিকেশন পাওয়া যায়।" },
      {
        q: "কোনো ইভেন্টে নিবন্ধন করব কীভাবে?",
        a: "ইভেন্ট পেজে “এখনই নিবন্ধন করুন” চাপুন। আপনি আয়োজকের নিজস্ব নিবন্ধন পেজে (প্রায়ই Google Form) চলে যাবেন। Event Koi নিবন্ধন বা পেমেন্ট নেয় না, তাই নিবন্ধন-সংক্রান্ত যেকোনো বিষয়ে আয়োজকের সঙ্গে যোগাযোগ করুন।",
      },
      { q: "ইভেন্ট ক্যালেন্ডারে যোগ করব কীভাবে?", a: "ইভেন্ট পেজের “ক্যালেন্ডারে যোগ করুন” ব্যবহার করুন। এতে একটি ক্যালেন্ডার ফাইল ডাউনলোড হয়, যা Google Calendar, Apple Calendar ও Outlook-এ কাজ করে।" },
      { q: "ফি দিয়েছিলাম, কিন্তু ইভেন্ট বাতিল হয়েছে। টাকা ফেরত দেবে কে?", a: "আয়োজক। পেমেন্ট সরাসরি আয়োজকদের কাছে যায়, তাই Event Koi টাকা ফেরত দিতে পারে না। কোনো লিস্টিং প্রতারণা মনে হলে রিপোর্ট করুন, আমরা ব্যবস্থা নেব।" },
      { q: "ইভেন্টের সময় কোন টাইম জোনে দেখানো হয়?", a: "সব সময় বাংলাদেশ সময়ে (GMT+6)।" },
    ],
  },
  {
    id: "organizers",
    title: "ইভেন্ট পোস্ট করা",
    faqs: [
      {
        q: "আয়োজক হব কীভাবে?",
        a: (
          <>
            <Link href="/signup?role=organizer">সাইন আপ</Link> করার সময় “ইভেন্ট পোস্ট করব” বেছে নিন, অথবা <Link href="/dashboard/settings#organizer">সেটিংস</Link> থেকে বদলে নিন। ইমেইল ঠিকানা নিশ্চিত করুন,
            তারপর পোস্ট করুন।
          </>
        ),
      },
      { q: "কোনো খরচ আছে?", a: "না। ইভেন্ট পোস্ট করা বিনামূল্যে।" },
      { q: "খসড়া সেভ করা যায়?", a: "হ্যাঁ। প্রকাশ না করা পর্যন্ত খসড়া শুধু আপনিই দেখতে পান।" },
      {
        q: "ইভেন্ট মুছব কীভাবে?",
        a: "ইভেন্টের সম্পাদনা পেজে গিয়ে সংক্ষিপ্ত কারণসহ “মুছে ফেলার অনুরোধ” পাঠান। একজন অ্যাডমিন বিষয়টি দেখবেন এবং সিদ্ধান্ত নোটিফিকেশনে জানিয়ে দেওয়া হবে। মুছতে সবসময় অ্যাডমিনের অনুমোদন লাগে, কারণ কেউ হয়তো নিবন্ধন করেছেন বা টাকা দিয়েছেন।",
      },
      {
        q: "ইভেন্ট অপ্রকাশিত করা যায়?",
        a: "হ্যাঁ, প্রথমবার প্রকাশের ২৪ ঘণ্টার মধ্যে আপনি নিজেই পারবেন (সম্পাদনা পেজে “অপ্রকাশিত করুন”)। এরপর সম্পাদনা পেজের নিচে “এই ইভেন্ট অপ্রকাশিত বা মুছে ফেলুন” থেকে অনুরোধ পাঠান, একজন অ্যাডমিন দেখবেন। বিস্তারিত তথ্য সবসময় সম্পাদনা করতে পারবেন।",
      },
      { q: "আমার ক্যাটাগরি তালিকায় নেই।", a: "“অন্যান্য” বেছে নিন এবং ইভেন্ট ফর্ম থেকে নতুন ক্যাটাগরির প্রস্তাব দিন। একজন অ্যাডমিন প্রস্তাবগুলো দেখেন।" },
      { q: "অন্য কোথাও থেকে ইভেন্টের তথ্য আনা যায়?", a: "হ্যাঁ। নতুন ইভেন্ট পেজে “Facebook বা অন্য পেজ থেকে ইমপোর্ট” ব্যবহার করে লিংক দিন বা ইভেন্টের লেখা পেস্ট করুন। ফর্মটি আগে থেকে পূরণ হয়ে যাবে, প্রকাশের আগে সব ঘর দেখে নিন।" },
      {
        q: "আমার ইভেন্ট স্থগিত হলো কেন?",
        a: (
          <>
            একজন মডারেটর দেখেছেন এটি আমাদের <Link href="/guidelines">কমিউনিটি নির্দেশিকা</Link> ভঙ্গ করে। কারণটি আপনার ইভেন্টে ও নোটিফিকেশনে দেখতে পাবেন। সমস্যা ঠিক করে পুনর্বিবেচনার
            জন্য <Link href="/contact">আমাদের সঙ্গে যোগাযোগ করুন</Link>।
          </>
        ),
      },
    ],
  },
  {
    id: "account",
    title: "অ্যাকাউন্ট ও গোপনীয়তা",
    faqs: [
      { q: "নিশ্চিতকরণ ইমেইল পাইনি।", a: "স্প্যাম ফোল্ডার দেখুন, তারপর পেজের উপরের ব্যানারে “লিংক আবার পাঠান” ব্যবহার করুন।" },
      { q: "পাসওয়ার্ড ভুলে গেছি।", a: <>ইমেইলে রিসেট লিংক পেতে <Link href="/forgot-password">পাসওয়ার্ড ভুলে গেছেন</Link> ব্যবহার করুন।</> },
      {
        q: "আমার তথ্য ডাউনলোড বা মুছব কীভাবে?",
        a: (
          <>
            <Link href="/dashboard/settings">সেটিংস</Link>-এ গিয়ে “আপনার তথ্য” দেখুন। সেখান থেকে আপনার সম্পর্কে রাখা সব তথ্য ডাউনলোড করতে বা অ্যাকাউন্ট মুছে ফেলতে পারবেন। আপনি ইভেন্ট
            পোস্ট করে থাকলে নিবন্ধনকারীদের সুরক্ষার জন্য আগে একজন অ্যাডমিন অনুরোধটি দেখবেন।
          </>
        ),
      },
      { q: "আমার অ্যাকাউন্ট স্থগিত বা নিষিদ্ধ করা হয়েছে।", a: <>ভুল হয়েছে মনে হলে <Link href="/appeal">আপিল করুন</Link>।</> },
    ],
  },
  {
    id: "safety",
    title: "নিরাপত্তা ও রিপোর্ট",
    faqs: [
      { q: "ভুয়া বা ক্ষতিকর ইভেন্ট রিপোর্ট করব কীভাবে?", a: "ইভেন্ট পেজের নিচে “এই ইভেন্ট রিপোর্ট করুন” ব্যবহার করুন। রিপোর্ট গোপন থাকে, কে রিপোর্ট করেছেন আয়োজক তা দেখতে পান না।" },
      { q: "কেউ আমার ছবি বা লোগো ব্যবহার করছে।", a: <>আমাদের <Link href="/copyright">কপিরাইট ও অপসারণ প্রক্রিয়া</Link> অনুসরণ করুন।</> },
    ],
  },
];

export default async function HelpPage() {
  const { lang } = await getT();
  const bn = lang === "bn";
  const sections = bn ? SECTIONS_BN : SECTIONS;
  return (
    <ContentPage title="Help centre" intro="Quick answers to the most common questions." toc={sections.map((s) => ({ id: s.id, label: s.title }))}>
      {sections.map((s) => (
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
      <h2 id="contact">{bn ? "এখনো সমস্যা?" : "Still stuck?"}</h2>
      {bn ? (
        <p>
          <Link href="/contact">আমাদের বার্তা পাঠান</Link>, আমরা উত্তর দেব।
        </p>
      ) : (
        <p>
          <Link href="/contact">Send us a message</Link> and we will get back to you.
        </p>
      )}
    </ContentPage>
  );
}
