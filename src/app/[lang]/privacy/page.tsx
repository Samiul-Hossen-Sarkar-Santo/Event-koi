import type { Metadata } from "next";
import { getT } from "@/i18n/server";
import Link from "next/link";
import { ContentPage, H2 } from "@/components/layout/content-page";
import { PrivacySummaryBn } from "@/components/legal/bn-summaries";
import { publicSettings } from "@/server/env";
import { siteConfig } from "@/config/site";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Privacy Policy"), description: t("How Event Koi collects, uses and protects personal data."), alternates: { canonical: "/privacy" } };
}

const TOC = [
  { id: "who", label: "Who we are" },
  { id: "collect", label: "What we collect" },
  { id: "use", label: "How we use it" },
  { id: "public", label: "What is public" },
  { id: "share", label: "Who we share it with" },
  { id: "transfers", label: "Storage outside Bangladesh" },
  { id: "retention", label: "How long we keep it" },
  { id: "rights", label: "Your rights and choices" },
  { id: "children", label: "Children and young people" },
  { id: "security", label: "Security" },
  { id: "cookies", label: "Cookies" },
  { id: "changes", label: "Changes" },
  { id: "contact", label: "Contact" },
];

export default function PrivacyPage() {
  const { contactEmail, operatorName, operatorLocation, appUrl } = publicSettings();
  return (
    <ContentPage
      bnSummary={<PrivacySummaryBn />}
      title="Privacy Policy"
      updated={siteConfig.legalEffectiveDate}
      toc={TOC}
      intro="This policy explains what personal data Event Koi collects, why, who can see it, and the choices you have. We collect as little as we need to run the service, we never sell your data, and we do not show ads."
    >
      <H2 id="who">1. Who we are</H2>
      <p>
        Event Koi (&ldquo;Event Koi&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;) is an online listing platform for events in Bangladesh, available at {appUrl}. It is operated by {operatorName}, {operatorLocation}. For
        the purposes of data protection law, we are the party that decides how and why your personal data is processed on Event Koi (the &ldquo;data controller&rdquo; or &ldquo;data fiduciary&rdquo;).
      </p>
      <p>
        We aim to follow the data protection principles of Bangladeshi law, including the Personal Data Protection Ordinance, 2025 as and when its provisions apply, as well as widely
        accepted international good practice. Questions about this policy can be sent to <a href={`mailto:${contactEmail}`}>{contactEmail}</a>.
      </p>

      <H2 id="collect">2. What we collect</H2>
      <h3>Information you give us</h3>
      <ul>
        <li>
          <strong>Account details:</strong> your name, username, email address and password (stored only as a one-way encrypted hash, which we cannot read), the account type you choose
          (participant or organizer), and for organizers the name of your club or organization.
        </li>
        <li>
          <strong>Optional profile details:</strong> profile photo, bio, university or school, website, skills and interests, and a phone number. Your phone number is never shown publicly.
        </li>
        <li>
          <strong>Consent records:</strong> when you accepted our Terms and this policy, which version you accepted, your confirmation of the age requirement, and your email preferences.
        </li>
        <li>
          <strong>Event listings (organizers):</strong> everything you put in an event, including descriptions, dates, venues, images, the names and titles of speakers and sponsors, and
          any contact details you choose to publish.
        </li>
        <li>
          <strong>Questions you ask organizers</strong>, together with your name.
        </li>
        <li>
          <strong>Sponsorship inquiries:</strong> company name, contact name, email, optional phone number and message. This form can be used without an account.
        </li>
        <li>
          <strong>Reports, ban appeals and contact form messages</strong>, including any details you include.
        </li>
      </ul>
      <h3>Information created when you use Event Koi</h3>
      <ul>
        <li>The events you save, your notifications and when you read them.</li>
        <li>Sign-in sessions: the time, your IP address and your browser&apos;s user-agent string, so you can end them from Settings and so we can detect misuse.</li>
        <li>
          Short-lived security counters keyed to your IP address or account, used to stop spam and password-guessing. These expire automatically, usually within an hour and never later than
          24 hours.
        </li>
        <li>
          Counts of event page views, saves and registration-button clicks. To count each person once, we store a one-way hash of your IP address and browser (or your account
          ID if you are signed in) next to the event for 90 days. The hash cannot be turned back into your IP address. We also note which kind of site sent you (for example Facebook
          or Google, never the full address) and keep daily totals. The public sees the view and save totals; organizers see totals for the events they run only.
        </li>
        <li>
          A count of visits to the whole site. To count each visitor once per day, the same kind of one-way hash is stored for 2 days and then deleted; after that only daily totals
          remain. Only administrators see these totals.
        </li>
        <li>Moderation records, such as warnings, suspensions, an audit log of administrator actions, and a history of changes made to each event.</li>
      </ul>
      <p>
        We do not collect sensitive personal data such as religion, health information, biometric data, political opinions or precise location, and we ask you not to include it in
        anything you post.
      </p>

      <H2 id="use">3. How we use your data and why</H2>
      <table>
        <thead>
          <tr>
            <th>Purpose</th>
            <th>Data used</th>
            <th>Legal basis</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Create and run your account, sign you in, show your dashboard</td>
            <td>Account details, sessions</td>
            <td>Providing the service you asked for (contract)</td>
          </tr>
          <tr>
            <td>Publish events and organizer profiles</td>
            <td>Event listings, organizer name and photo</td>
            <td>Contract</td>
          </tr>
          <tr>
            <td>Pass questions and sponsorship inquiries to organizers and send their replies</td>
            <td>Questions, inquiries, names and emails</td>
            <td>Contract, and your consent when you submit the form</td>
          </tr>
          <tr>
            <td>Send account emails (confirmation, password reset, security alerts, moderation decisions)</td>
            <td>Name, email</td>
            <td>Contract and legitimate interest in keeping accounts secure</td>
          </tr>
          <tr>
            <td>Send activity emails (replies, new questions on your events)</td>
            <td>Name, email</td>
            <td>Contract. You can turn these off in Settings.</td>
          </tr>
          <tr>
            <td>Send news and announcement emails</td>
            <td>Name, email</td>
            <td>Your consent (opt-in). You can withdraw it at any time.</td>
          </tr>
          <tr>
            <td>Prevent spam, fraud, abuse and password attacks; moderate content; handle appeals</td>
            <td>IP address, user agent, security counters, reports, moderation records</td>
            <td>Legitimate interest in a safe platform, and legal obligations</td>
          </tr>
          <tr>
            <td>Show organizers how their events perform</td>
            <td>Aggregate view, save and click counts</td>
            <td>Legitimate interest. Organizers never see who viewed or saved.</td>
          </tr>
          <tr>
            <td>Comply with the law and respond to lawful requests</td>
            <td>Any relevant data</td>
            <td>Legal obligation</td>
          </tr>
        </tbody>
      </table>
      <p>We do not use your data for advertising, we do not build marketing profiles, and we do not make automated decisions that have legal or similarly significant effects on you.</p>

      <H2 id="public">4. What other people can see</H2>
      <ul>
        <li>
          <strong>Organizers:</strong> your organizer profile (name or organization, username, photo, bio, website) and your published events are public and may be indexed by search
          engines and shown in link previews on social media.
        </li>
        <li>
          <strong>Questions:</strong> the organizer of the event sees your name and question. If the organizer publishes the answer, only your first name and your question appear on the
          event page.
        </li>
        <li>
          <strong>Sponsorship inquiries</strong> are seen only by the event&apos;s organizers and by our moderators when needed.
        </li>
        <li>
          <strong>Participants:</strong> participant profiles are not public. Saved events are private.
        </li>
        <li>
          <strong>Reports</strong> are confidential. We do not tell the reported person who reported them.
        </li>
      </ul>

      <H2 id="share">5. Who we share data with</H2>
      <p>We do not sell or rent personal data. We share it only in these cases:</p>
      <ul>
        <li>
          <strong>Event organizers</strong>, as described above. Organizers are independent and responsible for how they use the details you send them. Our Terms require them to use those
          details only to respond to you.
        </li>
        <li>
          <strong>Service providers</strong> who run parts of Event Koi for us under contracts that require them to protect your data and use it only on our instructions. These are our
          hosting provider, our database provider (MongoDB Atlas), our image storage and delivery provider (Cloudinary), our email delivery provider, and our network and security provider
          (Cloudflare), where used. When an organizer uses the event importer with a Facebook link, that link is sent to our web data provider (Bright Data), where used, to read the
          public event page.
        </li>
        <li>
          <strong>Registration pages you choose to visit.</strong> When you press &ldquo;Register&rdquo;, you leave Event Koi for a page run by the organizer or a third party (for example
          Google Forms). Their privacy policies apply there.
        </li>
        <li>
          <strong>Authorities</strong>, when we are required to by law, by court order, or where it is necessary to protect someone&apos;s safety. We will tell you about such a request when
          the law allows.
        </li>
        <li>
          <strong>A successor</strong>, if Event Koi is transferred to another operator. We will tell you before your data becomes subject to a different privacy policy.
        </li>
      </ul>

      <H2 id="transfers">6. Storage outside Bangladesh</H2>
      <p>
        Some of our service providers store or process data on servers outside Bangladesh, for example in Singapore, India, the European Union or the United States. We choose providers
        with strong security practices and contractual data protection commitments, keep the data we send them to a minimum, and will follow any localisation or transfer rules that
        apply to Event Koi under Bangladeshi law as they come into effect.
      </p>

      <H2 id="retention">7. How long we keep data</H2>
      <table>
        <thead>
          <tr>
            <th>Data</th>
            <th>How long</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Account and profile</td>
            <td>Until you delete your account</td>
          </tr>
          <tr>
            <td>Events</td>
            <td>Until a moderator deletes them (organizers can ask us to), or the organizer&apos;s account is deleted</td>
          </tr>
          <tr>
            <td>Questions and sponsorship inquiries</td>
            <td>Until the related event is deleted. Questions you asked are anonymised if you delete your account.</td>
          </tr>
          <tr>
            <td>Sign-in sessions</td>
            <td>Up to 30 days (12 hours for administrators), or until you sign out</td>
          </tr>
          <tr>
            <td>Email confirmation and password reset links</td>
            <td>48 hours and 1 hour</td>
          </tr>
          <tr>
            <td>Security counters (rate limits)</td>
            <td>Up to 24 hours</td>
          </tr>
          <tr>
            <td>Notifications</td>
            <td>6 months</td>
          </tr>
          <tr>
            <td>Administrator audit log</td>
            <td>12 months</td>
          </tr>
          <tr>
            <td>Event edit history</td>
            <td>12 months, even if the event is deleted (to investigate fraud)</td>
          </tr>
          <tr>
            <td>Records used to count each person once per event</td>
            <td>90 days</td>
          </tr>
          <tr>
            <td>Daily view and click totals per event (no personal data)</td>
            <td>About 13 months</td>
          </tr>
          <tr>
            <td>Contact form messages</td>
            <td>In our support mailbox for up to 24 months</td>
          </tr>
          <tr>
            <td>Backups maintained by our database provider</td>
            <td>Overwritten on the provider&apos;s rolling schedule</td>
          </tr>
        </tbody>
      </table>

      <H2 id="rights">8. Your rights and choices</H2>
      <p>You can:</p>
      <ul>
        <li>
          <strong>See and correct</strong> your data at any time in <Link href="/dashboard/settings">Settings</Link>.
        </li>
        <li>
          <strong>Download</strong> a copy of the data we hold about you in a machine-readable format with &ldquo;Download my data&rdquo; in Settings.
        </li>
        <li>
          <strong>Delete</strong> your account and personal data permanently with &ldquo;Delete my account&rdquo; in Settings. If you have posted events, an admin reviews the request
          first (we aim to decide within 7 days) so that people who registered for your events are protected from fraud. We may delay or decline deletion only where we need the data
          to investigate suspected fraud or to meet a legal obligation, and we will tell you why.
        </li>
        <li>
          <strong>Withdraw consent</strong> for optional emails at any time in Settings or from the link in any such email. Withdrawing consent does not affect processing that happened
          before.
        </li>
        <li>
          <strong>Object</strong> to processing based on legitimate interest, or ask us to restrict it, by contacting us.
        </li>
        <li>
          <strong>Complain</strong> to us first so we can fix it, and to the relevant data protection authority in Bangladesh once it is in operation.
        </li>
      </ul>
      <p>
        For requests you cannot complete in Settings, email <a href={`mailto:${contactEmail}`}>{contactEmail}</a>. We may need to confirm your identity, and we aim to respond within 30
        days.
      </p>

      <H2 id="children">9. Children and young people</H2>
      <p>
        You must be at least 13 years old to create an account. If you are under 18, you may use Event Koi only with the permission of a parent or guardian, who should read this policy
        with you. We do not knowingly collect data from children under 13, and we do not profile, track or target young people for advertising. If you are a parent or guardian and
        believe your child has given us personal data without permission, contact us and we will delete it.
      </p>

      <H2 id="security">10. Security</H2>
      <p>
        We protect data with encrypted connections (HTTPS), hashed passwords, short-lived and revocable sessions, rate limiting, strict access controls for administrators, security headers,
        and checks on every uploaded file. No system is perfectly secure. If we become aware of a breach that affects your personal data, we will notify the relevant authority and the
        people affected as required by law, and tell you what we are doing about it.
      </p>

      <H2 id="cookies">11. Cookies</H2>
      <p>
        We use a strictly necessary cookie to keep you signed in and a preference cookie to remember your language. Your light or dark theme choice is saved only in your own browser.
        We do not use advertising or tracking cookies. See our <Link href="/cookies">Cookie Policy</Link>.
      </p>

      <H2 id="changes">12. Changes to this policy</H2>
      <p>
        We may update this policy as Event Koi or the law changes. The date at the top shows the latest version. If a change materially affects how we use your data, we will tell you by
        email or with a notice on the site before it takes effect, and ask for your consent again where the law requires.
      </p>

      <H2 id="contact">13. Contact</H2>
      <p>
        {operatorName}, {operatorLocation}
        <br />
        Email: <a href={`mailto:${contactEmail}`}>{contactEmail}</a>
        <br />
        Or use our <Link href="/contact">contact form</Link> and choose &ldquo;Privacy or data request&rdquo;.
      </p>
    </ContentPage>
  );
}
