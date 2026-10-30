import type { Metadata } from "next";
import Link from "next/link";
import { ContentPage, H2 } from "@/components/layout/content-page";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = { title: "Community Guidelines", description: "What is and is not allowed on Event Koi.", alternates: { canonical: "/guidelines" } };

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

export default function GuidelinesPage() {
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
