import type { Metadata } from "next";
import { getT } from "@/i18n/server";
import Link from "next/link";
import { ContentPage, H2 } from "@/components/layout/content-page";
import { TermsSummaryBn } from "@/components/legal/bn-summaries";
import { publicSettings } from "@/server/env";
import { siteConfig } from "@/config/site";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Terms of Service"), description: t("The rules for using Event Koi."), alternates: { canonical: "/terms" } };
}

const TOC = [
  { id: "agreement", label: "Agreement" },
  { id: "eligibility", label: "Who can use Event Koi" },
  { id: "accounts", label: "Your account" },
  { id: "service", label: "What Event Koi is (and is not)" },
  { id: "organizers", label: "Rules for organizers" },
  { id: "participants", label: "Rules for participants" },
  { id: "content", label: "Your content" },
  { id: "conduct", label: "Acceptable use" },
  { id: "moderation", label: "Moderation and termination" },
  { id: "ip", label: "Our intellectual property" },
  { id: "third-party", label: "Third-party sites" },
  { id: "disclaimers", label: "Disclaimers" },
  { id: "liability", label: "Limitation of liability" },
  { id: "indemnity", label: "Indemnity" },
  { id: "changes", label: "Changes" },
  { id: "law", label: "Governing law and disputes" },
  { id: "general", label: "General" },
];

export default function TermsPage() {
  const { contactEmail, operatorName, operatorLocation, appUrl } = publicSettings();
  return (
    <ContentPage
      bnSummary={<TermsSummaryBn />}
      title="Terms of Service"
      updated={siteConfig.legalEffectiveDate}
      toc={TOC}
      intro="Please read these terms carefully. They explain what you can expect from Event Koi and what we expect from you. The short version: post honest events, respect people, and remember that organizers, not Event Koi, run the events."
    >
      <H2 id="agreement">1. Agreement</H2>
      <p>
        These Terms of Service (&ldquo;Terms&rdquo;) are an agreement between you and {operatorName} of {operatorLocation} (&ldquo;Event Koi&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;) for
        your use of the website at {appUrl} and related services (the &ldquo;Service&rdquo;). By creating an account or using the Service you agree to these Terms, our{" "}
        <Link href="/guidelines">Community Guidelines</Link>, our <Link href="/copyright">Copyright and Takedown Policy</Link> and our <Link href="/disclaimer">Event Disclaimer</Link>,
        which form part of these Terms. Our <Link href="/privacy">Privacy Policy</Link> explains how we handle personal data. If you do not agree, do not use the Service.
      </p>
      <p>If you use Event Koi on behalf of a club, society, institution or company, you confirm that you are authorised to accept these Terms for it, and &ldquo;you&rdquo; includes it.</p>

      <H2 id="eligibility">2. Who can use Event Koi</H2>
      <ul>
        <li>You must be at least 13 years old to create an account.</li>
        <li>If you are under 18, you may use the Service only with the permission of a parent or guardian, who agrees to these Terms on your behalf and is responsible for your use.</li>
        <li>
          Organizer accounts are for people aged 18 or over, or for younger members of a school or university club who post with the approval of a teacher, advisor or other responsible
          adult at their institution.
        </li>
        <li>You may not use the Service if we have previously banned you, unless we agree in writing.</li>
      </ul>

      <H2 id="accounts">3. Your account</H2>
      <ul>
        <li>Give accurate information and keep it up to date. Use your real name or your organization&apos;s real name.</li>
        <li>Keep your password secret and do not share your account. You are responsible for activity on your account.</li>
        <li>Tell us straight away if you think someone else has accessed your account.</li>
        <li>One person may hold one participant account. Organizations may have one organizer account per club or team unless we agree otherwise.</li>
        <li>
          You can delete your account at any time from Settings. If you have posted events, an admin reviews the request first, because people may have registered for or paid
          for those events. We aim to decide within 7 days. If we have reason to suspect fraud, we may decline, keep the events and suspend the account while we investigate.
        </li>
      </ul>

      <H2 id="service">4. What Event Koi is, and what it is not</H2>
      <p>Event Koi is a listing and discovery platform. Organizers publish information about their events, and visitors find them.</p>
      <ul>
        <li>
          <strong>We do not organize, host, run, sponsor or endorse the events listed</strong>, unless we clearly say so on a specific event.
        </li>
        <li>
          <strong>We do not sell tickets, take registrations or handle payments.</strong> Registration links lead to pages operated by organizers or third parties. Any registration fee,
          refund, prize or other arrangement is strictly between you and the organizer.
        </li>
        <li>
          We do not check every listing before it goes live, and we cannot guarantee that event information is accurate, complete or up to date, or that an event will take place as
          described. Always confirm important details with the organizer.
        </li>
      </ul>
      <p>
        We may change, add or remove features, and we may suspend the Service for maintenance or for reasons outside our control. The Service is currently provided free of charge. If we
        ever introduce paid features, we will tell you the price and terms before you are charged.
      </p>

      <H2 id="organizers">5. Rules for organizers</H2>
      <p>When you post an event, you promise that:</p>
      <ol>
        <li>You are the organizer of the event or are authorised by the organizer to publish it.</li>
        <li>All information is accurate and not misleading, including dates, venue, eligibility, fees, prizes and the identity of sponsors, partners, judges and speakers.</li>
        <li>
          You have the right to use every image, logo, name and piece of text you upload, including the permission of people shown in photos and of any sponsor or partner you name.
        </li>
        <li>The event and its promotion comply with the law, and with the rules of any venue or institution involved, and you hold any permissions the event needs.</li>
        <li>You will deliver advertised prizes and honour advertised terms, or clearly tell participants in time if something changes.</li>
        <li>You will update or remove the listing promptly if the event is changed, postponed or cancelled.</li>
        <li>
          You can unpublish an event yourself within 24 hours of first publishing it. After that, and to delete an event at any time, you send a request from the event&apos;s
          edit page and an admin decides. We may decline while people have registered or paid, or while we look into a complaint. You can still correct your event&apos;s details.
        </li>
        <li>
          We keep a history of every change you save to an event, so moderators can see what a listing said before it was edited. Each event page shows how many people have
          viewed it.
        </li>
        <li>
          If you use the event importer, you will only import events that you organize or have permission to post, and you will check and correct the imported details before publishing.
          Imported text and images are your content under these Terms.
        </li>
        <li>
          You are responsible for your registration forms and for any personal data and payments you collect through them, and you will handle that data lawfully, securely and only for
          running your event.
        </li>
        <li>
          You will use the names, emails and other details of people who send you questions or sponsorship inquiries through Event Koi only to reply to them about that event, will not
          add them to mailing lists without their consent, and will not sell or share them.
        </li>
        <li>You will not use Event Koi to collect money for purposes other than the listed event, or to run fundraising, lotteries, gambling, multi-level marketing or investment schemes.</li>
      </ol>
      <p>
        You are solely responsible for your events, including the safety and conduct of participants at them, and for any claims arising from them. We may display your events in search
        results, category pages, our social media and promotional material, and with link previews on other platforms.
      </p>

      <H2 id="participants">6. Rules for participants</H2>
      <ul>
        <li>Check event details, eligibility and fees with the organizer before registering or paying.</li>
        <li>Ask questions respectfully and do not send spam or unrelated messages to organizers.</li>
        <li>Report listings you believe are fake, misleading or harmful so our moderators can review them.</li>
      </ul>

      <H2 id="content">7. Your content</H2>
      <p>
        You keep ownership of the content you post, such as event descriptions, images, questions and answers (&ldquo;Your Content&rdquo;). You grant Event Koi a worldwide, non-exclusive,
        royalty-free licence to host, store, reproduce, adapt (for example to resize images or create previews), display and distribute Your Content for the purpose of operating,
        improving and promoting the Service. This licence ends when Your Content is deleted from the Service, except for copies kept in routine backups for a limited time, content that
        others have already shared, and where we must keep it by law.
      </p>
      <p>You are responsible for Your Content. We do not claim ownership of it and we are not responsible for it, but we may remove it as described below.</p>

      <H2 id="conduct">8. Acceptable use</H2>
      <p>
        You must follow our <Link href="/guidelines">Community Guidelines</Link>. In particular, you must not:
      </p>
      <ul>
        <li>post fake, fraudulent, deceptive or duplicate events, or impersonate any person, club, institution or brand;</li>
        <li>post content that is unlawful, hateful, harassing, threatening, sexually explicit, violent, defamatory, or that infringes anyone&apos;s rights, including privacy and intellectual property;</li>
        <li>publish other people&apos;s personal information without their permission;</li>
        <li>send spam, chain messages or unsolicited advertising;</li>
        <li>
          scrape, copy or harvest data from the Service by automated means, other than search engines indexing public pages, or use the Service to build a competing database;
        </li>
        <li>
          probe, scan or test the security of the Service, interfere with its operation, upload malware, bypass rate limits or access controls, or access accounts or data that are not
          yours. If you find a security issue, please report it to {contactEmail} and give us a reasonable time to fix it before disclosing it;
        </li>
        <li>use the Service in a way that breaks any law of Bangladesh or of the place where you are.</li>
      </ul>

      <H2 id="moderation">9. Moderation, suspension and termination</H2>
      <p>
        We may review, edit for formatting, hide, suspend or remove any content, and we may warn, restrict, suspend or ban any account, if we reasonably believe it breaks these Terms or our
        guidelines, creates risk for others or for Event Koi, or if the law requires it. Where practical we will tell you what we did and why. Serious or repeated violations can lead to a
        permanent ban without warning.
      </p>
      <p>
        If you think we made a mistake, you can <Link href="/appeal">appeal</Link>. We do not have to monitor content, and a decision not to remove something does not mean we approve of
        it.
      </p>
      <p>
        You may stop using the Service and delete your account at any time. We may end or suspend the Service, or your access to it, with reasonable notice where possible. Sections 7
        (for already shared content and backups) and 11 to 17 continue to apply after termination.
      </p>

      <H2 id="ip">10. Our intellectual property</H2>
      <p>
        The Event Koi name, logo, design and software belong to us or our licensors. You may not use them without our written permission, except to refer to the Service accurately (for
        example, &ldquo;find us on Event Koi&rdquo;).
      </p>

      <H2 id="third-party">11. Third-party sites and services</H2>
      <p>
        Event pages link to registration forms, websites, maps and social networks run by others. We do not control them and are not responsible for their content, availability,
        security or privacy practices. Your use of them is at your own risk and under their terms.
      </p>

      <H2 id="disclaimers">12. Disclaimers</H2>
      <p>
        The Service is provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo;. To the fullest extent permitted by law, we make no warranties, express or implied, about the Service or
        any event listed on it, including warranties of accuracy, availability, fitness for a particular purpose and non-infringement. We do not guarantee that the Service will be
        uninterrupted, secure or error-free. Nothing in these Terms excludes rights you have under law that cannot be excluded. See also our <Link href="/disclaimer">Event Disclaimer</Link>.
      </p>

      <H2 id="liability">13. Limitation of liability</H2>
      <p>To the fullest extent permitted by law:</p>
      <ul>
        <li>
          Event Koi is not liable for any loss or damage arising from an event listed on the Service, including fees paid to organizers, cancelled or changed events, prizes not delivered,
          travel or accommodation costs, or injury, loss or damage at or in connection with an event.
        </li>
        <li>Event Koi is not liable for indirect or consequential loss, loss of profits, revenue, data or opportunity.</li>
        <li>
          Our total liability to you for any claim relating to the Service is limited to the greater of the amount you paid us in the 12 months before the claim (currently zero, as the
          Service is free) and five thousand Bangladeshi Taka (BDT 5,000).
        </li>
      </ul>
      <p>These limits do not apply to liability that cannot be limited by law, including liability for fraud or for death or personal injury caused by our negligence.</p>

      <H2 id="indemnity">14. Indemnity</H2>
      <p>
        If you are an organizer, you agree to compensate Event Koi and its operators for any claims, losses, damages and reasonable legal costs arising from your events, your content, or
        your breach of these Terms or of the law, including claims by participants, sponsors, venues and rights holders.
      </p>

      <H2 id="changes">15. Changes to these Terms</H2>
      <p>
        We may update these Terms from time to time. We will post the new version here with a new date and, for material changes, give you notice by email or on the site at least 14 days
        before they take effect, except where a change is needed sooner for legal or security reasons. If you keep using the Service after the changes take effect, you accept the new
        Terms. If you do not agree, stop using the Service and delete your account.
      </p>

      <H2 id="law">16. Governing law and disputes</H2>
      <p>
        These Terms are governed by the laws of the People&apos;s Republic of Bangladesh. Before starting any formal proceedings, please contact us at {contactEmail} so we can try to resolve
        the issue informally within 30 days. If we cannot, the courts of Dhaka, Bangladesh will have jurisdiction, without affecting any mandatory right you may have to bring a claim
        where you live.
      </p>

      <H2 id="general">17. General</H2>
      <ul>
        <li>These Terms, together with the documents they refer to, are the entire agreement between you and Event Koi about the Service.</li>
        <li>If any part of these Terms is found unenforceable, the rest stays in effect.</li>
        <li>If we do not enforce a right straight away, we have not given it up.</li>
        <li>You may not transfer your rights under these Terms. We may transfer ours to a successor operator of the Service, and will tell you if we do.</li>
        <li>We may send you notices by email to the address on your account or by posting them on the Service.</li>
        <li>If these Terms are translated, the English version prevails in case of conflict.</li>
      </ul>
      <p>
        Questions about these Terms: <a href={`mailto:${contactEmail}`}>{contactEmail}</a>.
      </p>
    </ContentPage>
  );
}
