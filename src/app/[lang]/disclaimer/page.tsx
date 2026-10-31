import type { Metadata } from "next";
import { getT } from "@/i18n/server";
import Link from "next/link";
import { ContentPage, H2 } from "@/components/layout/content-page";
import { DisclaimerSummaryBn } from "@/components/legal/bn-summaries";
import { siteConfig } from "@/config/site";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Event Disclaimer"), description: t("Event Koi lists events run by independent organizers."), alternates: { canonical: "/disclaimer" } };
}

export default function DisclaimerPage() {
  return (
    <ContentPage
      bnSummary={<DisclaimerSummaryBn />}
      title="Event Disclaimer"
      updated={siteConfig.legalEffectiveDate}
      intro="Event Koi helps you discover events. The events themselves are run by independent organizers. Please read this before you register or pay for anything."
    >
      <H2 id="listing">We list events; we do not run them</H2>
      <p>
        Every event on Event Koi is posted by its organizer, such as a club, student society, institution or company. Unless an event page clearly says otherwise, Event Koi does not
        organize, host, sponsor, endorse or guarantee it, and is not a party to any agreement between you and the organizer.
      </p>

      <H2 id="accuracy">Check the details</H2>
      <p>
        Organizers are responsible for the accuracy of their listings. Dates, venues, eligibility rules, fees and prizes can change. Before you register, travel or pay, confirm the details
        on the organizer&apos;s own registration page or by contacting them.
      </p>

      <H2 id="payments">Payments, refunds and prizes</H2>
      <p>
        Event Koi never takes payments. If an event charges a fee, you pay the organizer directly, usually through their own form or mobile payment details. Refunds, cancellations and
        prizes are the organizer&apos;s responsibility.
      </p>

      <H2 id="scams">Avoiding scams</H2>
      <ul>
        <li>Be careful if an organizer asks you to pay a personal mobile wallet with no receipt, or pressures you to pay quickly.</li>
        <li>Be wary of prizes that look too good to be true, or events that ask for unnecessary personal details such as ID card numbers or passwords.</li>
        <li>Check the organizer&apos;s profile, their other events, and their official social media pages.</li>
        <li>If something looks wrong, do not pay, and use &ldquo;Report this event&rdquo; so our moderators can investigate.</li>
      </ul>

      <H2 id="safety">Your safety</H2>
      <p>
        Attend events at your own risk and follow the venue&apos;s rules. Parents and guardians should supervise younger participants. Event Koi is not responsible for anything that
        happens at or because of an event.
      </p>

      <H2 id="more">More information</H2>
      <p>
        This disclaimer is part of our <Link href="/terms">Terms of Service</Link>, which include the full limitation of liability.
      </p>
    </ContentPage>
  );
}
