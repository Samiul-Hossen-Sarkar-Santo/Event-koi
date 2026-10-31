import type { Metadata } from "next";
import { getT } from "@/i18n/server";
import Link from "next/link";
import { ContentPage, H2 } from "@/components/layout/content-page";
import { siteConfig } from "@/config/site";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Community Guidelines"), description: t("What is and is not allowed on Event Koi."), alternates: { canonical: "/guidelines" } };
}

const TOC = [
  { id: "welcome", label: "What belongs here" },
  { id: "honest", label: "Be honest" },
  { id: "not-allowed", label: "Not allowed" },
  { id: "respect", label: "Be respectful" },
  { id: "privacy", label: "Respect privacy" },
  { id: "ip", label: "Respect creators" },
  { id: "enforcement", label: "How we enforce" },
  { id: "report", label: "Reporting" },
];

export default async function GuidelinesPage() {
  const { lang } = await getT();
  if (lang === "bn") return <GuidelinesBn />;
  return (
    <ContentPage
      title="Community Guidelines"
      updated={siteConfig.legalEffectiveDate}
      toc={TOC}
      intro="Event Koi works because people can trust what they find here. These guidelines apply to everything posted on the platform: events, profiles, questions, answers and messages."
    >
      <H2 id="welcome">What belongs on Event Koi</H2>
      <p>
        Events that people in Bangladesh can join or attend: competitions (hackathons, programming contests, business and case competitions, olympiads, quizzes, debates, robotics, science
        fairs, sports and esports), workshops, seminars, conferences, career fairs, and cultural and community events. Online events are welcome if they are open to people in Bangladesh.
      </p>

      <H2 id="honest">Be honest</H2>
      <ul>
        <li>Post only real events that you organize or are authorised to promote.</li>
        <li>Give accurate dates, venues, fees, eligibility and prize information. Do not exaggerate prizes or imply partnerships that do not exist.</li>
        <li>Only name sponsors, judges, speakers and partners who have agreed to be named.</li>
        <li>Post each event once. Edit the existing listing instead of reposting it.</li>
        <li>Update or remove your listing quickly if the event changes or is cancelled.</li>
      </ul>

      <H2 id="not-allowed">Not allowed</H2>
      <ul>
        <li>Fake events, scams, phishing, or events that exist mainly to collect fees or personal data.</li>
        <li>Gambling, betting, lotteries, pyramid or multi-level marketing schemes, and get-rich-quick or investment schemes.</li>
        <li>Sale of drugs, weapons, alcohol or tobacco, or anything else that is illegal in Bangladesh.</li>
        <li>Sexually explicit content, or any content that sexualises minors.</li>
        <li>Content that promotes violence, terrorism, self-harm or dangerous activities.</li>
        <li>Hate speech or discrimination based on religion, ethnicity, caste, gender, disability, sexual orientation or any other protected characteristic.</li>
        <li>Content intended to incite communal tension, or political campaign rallies and fundraising for political parties.</li>
        <li>Impersonation of a person, club, institution, company or Event Koi.</li>
        <li>Spam, misleading links, malware, or attempts to manipulate views, clicks or saves.</li>
      </ul>

      <H2 id="respect">Be respectful</H2>
      <ul>
        <li>No harassment, bullying, threats or personal attacks in questions, answers or messages.</li>
        <li>Organizers: answer questions politely and do not shame participants.</li>
        <li>Disagree with a decision? Use the appeal process instead of abusing moderators or other users.</li>
      </ul>

      <H2 id="privacy">Respect privacy</H2>
      <ul>
        <li>Do not post other people&apos;s phone numbers, addresses, ID numbers or private photos.</li>
        <li>Use the details of people who contact you only to reply about your event.</li>
        <li>Registration forms should ask only for what you actually need to run the event, and say how you will use it.</li>
      </ul>

      <H2 id="ip">Respect creators</H2>
      <p>
        Only upload images, logos and text you created or have permission to use. If someone has used your work without permission, see our{" "}
        <Link href="/copyright">Copyright and Takedown Policy</Link>.
      </p>

      <H2 id="enforcement">How we enforce these guidelines</H2>
      <p>Depending on how serious and how frequent a problem is, moderators may:</p>
      <ol>
        <li>remove or suspend a listing or a question;</li>
        <li>send a warning;</li>
        <li>restrict an account from posting, asking questions or reporting;</li>
        <li>suspend an account temporarily;</li>
        <li>ban an account permanently.</li>
      </ol>
      <p>
        Scams, threats, content sexualising minors and similar serious harms lead to an immediate ban and, where required, a report to the authorities. You can{" "}
        <Link href="/appeal">appeal</Link> any account decision.
      </p>

      <H2 id="report">Reporting</H2>
      <p>
        Use &ldquo;Report this event&rdquo; on any event page, or &ldquo;Report&rdquo; on an organizer profile. Reports are confidential. If someone is in immediate danger, contact the
        police on 999 first.
      </p>
    </ContentPage>
  );
}

const TOC_BN = [
  { id: "welcome", label: "এখানে কী পোস্ট করা যায়" },
  { id: "honest", label: "সৎ থাকুন" },
  { id: "not-allowed", label: "যা নিষিদ্ধ" },
  { id: "respect", label: "সম্মান বজায় রাখুন" },
  { id: "privacy", label: "গোপনীয়তার প্রতি সম্মান" },
  { id: "ip", label: "নির্মাতাদের প্রতি সম্মান" },
  { id: "enforcement", label: "আমরা কীভাবে প্রয়োগ করি" },
  { id: "report", label: "রিপোর্ট করা" },
];

function GuidelinesBn() {
  return (
    <ContentPage
      title="কমিউনিটি নির্দেশিকা"
      updated={siteConfig.legalEffectiveDate}
      toc={TOC_BN}
      intro="মানুষ এখানে যা পায় তার ওপর ভরসা করতে পারে বলেই Event Koi কাজ করে। প্ল্যাটফর্মে পোস্ট করা সবকিছুর ক্ষেত্রে এই নির্দেশিকা প্রযোজ্য: ইভেন্ট, প্রোফাইল, প্রশ্ন, উত্তর এবং বার্তা।"
    >
      <H2 id="welcome">Event Koi-তে কী পোস্ট করা যায়</H2>
      <p>
        বাংলাদেশের মানুষ যেসব ইভেন্টে যোগ দিতে বা অংশ নিতে পারেন: প্রতিযোগিতা (হ্যাকাথন, প্রোগ্রামিং কনটেস্ট, বিজনেস ও কেস কম্পিটিশন, অলিম্পিয়াড, কুইজ, বিতর্ক, রোবটিক্স, বিজ্ঞান মেলা,
        খেলাধুলা ও ই-স্পোর্টস), কর্মশালা, সেমিনার, কনফারেন্স, ক্যারিয়ার ফেয়ার এবং সাংস্কৃতিক ও কমিউনিটি ইভেন্ট। বাংলাদেশের মানুষের জন্য উন্মুক্ত হলে অনলাইন ইভেন্টও স্বাগত।
      </p>

      <H2 id="honest">সৎ থাকুন</H2>
      <ul>
        <li>শুধু সত্যিকারের ইভেন্ট পোস্ট করুন, যা আপনি আয়োজন করছেন বা প্রচারের অনুমতি পেয়েছেন।</li>
        <li>তারিখ, ভেন্যু, ফি, যোগ্যতা ও পুরস্কারের সঠিক তথ্য দিন। পুরস্কার বাড়িয়ে বলবেন না বা অস্তিত্বহীন অংশীদারত্বের ইঙ্গিত দেবেন না।</li>
        <li>শুধু সেইসব স্পনসর, বিচারক, বক্তা ও অংশীদারের নাম দিন যাঁরা নাম প্রকাশে সম্মত হয়েছেন।</li>
        <li>প্রতিটি ইভেন্ট একবারই পোস্ট করুন। আবার পোস্ট না করে আগের লিস্টিং সম্পাদনা করুন।</li>
        <li>ইভেন্ট বদলে গেলে বা বাতিল হলে দ্রুত লিস্টিং আপডেট করুন বা সরিয়ে ফেলুন।</li>
      </ul>

      <H2 id="not-allowed">যা নিষিদ্ধ</H2>
      <ul>
        <li>ভুয়া ইভেন্ট, প্রতারণা, ফিশিং, অথবা মূলত ফি বা ব্যক্তিগত তথ্য সংগ্রহের জন্য বানানো ইভেন্ট।</li>
        <li>জুয়া, বাজি, লটারি, পিরামিড বা মাল্টি-লেভেল মার্কেটিং স্কিম, এবং দ্রুত ধনী হওয়ার বা বিনিয়োগের স্কিম।</li>
        <li>মাদক, অস্ত্র, অ্যালকোহল বা তামাক বিক্রি, অথবা বাংলাদেশে অবৈধ যেকোনো কিছু।</li>
        <li>যৌন স্পষ্ট কনটেন্ট, অথবা অপ্রাপ্তবয়স্কদের যৌনভাবে উপস্থাপন করে এমন যেকোনো কনটেন্ট।</li>
        <li>সহিংসতা, সন্ত্রাস, আত্মক্ষতি বা বিপজ্জনক কাজে উৎসাহ দেয় এমন কনটেন্ট।</li>
        <li>ধর্ম, জাতিসত্তা, বর্ণ, লিঙ্গ, প্রতিবন্ধিতা, যৌন অভিমুখিতা বা অন্য কোনো সুরক্ষিত বৈশিষ্ট্যের ভিত্তিতে ঘৃণাসূচক বক্তব্য বা বৈষম্য।</li>
        <li>সাম্প্রদায়িক উত্তেজনা ছড়ানোর উদ্দেশ্যে কনটেন্ট, অথবা রাজনৈতিক প্রচার সমাবেশ ও রাজনৈতিক দলের তহবিল সংগ্রহ।</li>
        <li>কোনো ব্যক্তি, ক্লাব, প্রতিষ্ঠান, কোম্পানি বা Event Koi-এর ছদ্মবেশ ধারণ।</li>
        <li>স্প্যাম, বিভ্রান্তিকর লিংক, ম্যালওয়্যার, অথবা ভিউ, ক্লিক বা সেভ কৃত্রিমভাবে বাড়ানোর চেষ্টা।</li>
      </ul>

      <H2 id="respect">সম্মান বজায় রাখুন</H2>
      <ul>
        <li>প্রশ্ন, উত্তর বা বার্তায় হয়রানি, বুলিং, হুমকি বা ব্যক্তিগত আক্রমণ চলবে না।</li>
        <li>আয়োজকেরা: ভদ্রভাবে প্রশ্নের উত্তর দিন এবং অংশগ্রহণকারীদের হেয় করবেন না।</li>
        <li>কোনো সিদ্ধান্তে আপত্তি থাকলে মডারেটর বা অন্য ব্যবহারকারীদের সঙ্গে খারাপ আচরণ না করে আপিল প্রক্রিয়া ব্যবহার করুন।</li>
      </ul>

      <H2 id="privacy">গোপনীয়তার প্রতি সম্মান</H2>
      <ul>
        <li>অন্যের ফোন নম্বর, ঠিকানা, পরিচয়পত্রের নম্বর বা ব্যক্তিগত ছবি পোস্ট করবেন না।</li>
        <li>যাঁরা আপনার সঙ্গে যোগাযোগ করেন, তাঁদের তথ্য শুধু আপনার ইভেন্ট নিয়ে উত্তর দিতে ব্যবহার করুন।</li>
        <li>নিবন্ধন ফর্মে শুধু ইভেন্ট চালাতে সত্যিই যা দরকার তা-ই চান, এবং কীভাবে ব্যবহার করবেন তা জানান।</li>
      </ul>

      <H2 id="ip">নির্মাতাদের প্রতি সম্মান</H2>
      <p>
        শুধু নিজের তৈরি বা ব্যবহারের অনুমতি আছে এমন ছবি, লোগো ও লেখা আপলোড করুন। কেউ অনুমতি ছাড়া আপনার কাজ ব্যবহার করলে আমাদের{" "}
        <Link href="/copyright">কপিরাইট ও অপসারণ নীতি</Link> দেখুন।
      </p>

      <H2 id="enforcement">আমরা কীভাবে এই নির্দেশিকা প্রয়োগ করি</H2>
      <p>সমস্যা কতটা গুরুতর এবং কতবার ঘটছে তার ওপর নির্ভর করে মডারেটরেরা:</p>
      <ol>
        <li>কোনো লিস্টিং বা প্রশ্ন সরিয়ে দিতে বা স্থগিত করতে পারেন;</li>
        <li>সতর্কবার্তা পাঠাতে পারেন;</li>
        <li>কোনো অ্যাকাউন্টের পোস্ট করা, প্রশ্ন করা বা রিপোর্ট করা সীমিত করতে পারেন;</li>
        <li>অ্যাকাউন্ট সাময়িকভাবে স্থগিত করতে পারেন;</li>
        <li>অ্যাকাউন্ট স্থায়ীভাবে নিষিদ্ধ করতে পারেন।</li>
      </ol>
      <p>
        প্রতারণা, হুমকি, অপ্রাপ্তবয়স্কদের যৌনভাবে উপস্থাপনকারী কনটেন্ট এবং এ ধরনের গুরুতর ক্ষতির ক্ষেত্রে সঙ্গে সঙ্গে নিষেধাজ্ঞা দেওয়া হয় এবং প্রয়োজনে কর্তৃপক্ষকে জানানো হয়। অ্যাকাউন্ট-সংক্রান্ত যেকোনো
        সিদ্ধান্তের বিরুদ্ধে আপনি <Link href="/appeal">আপিল</Link> করতে পারেন।
      </p>

      <H2 id="report">রিপোর্ট করা</H2>
      <p>
        যেকোনো ইভেন্ট পেজে &ldquo;এই ইভেন্ট রিপোর্ট করুন&rdquo; অথবা আয়োজকের প্রোফাইলে &ldquo;রিপোর্ট&rdquo; ব্যবহার করুন। রিপোর্ট গোপন রাখা হয়। কেউ তাৎক্ষণিক বিপদে থাকলে আগে ৯৯৯-এ
        পুলিশের সঙ্গে যোগাযোগ করুন।
      </p>
    </ContentPage>
  );
}
