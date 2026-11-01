import type { Metadata } from "next";
import { getT } from "@/i18n/server";
import Link from "next/link";
import { ContentPage, H2 } from "@/components/layout/content-page";
import { CookiesSummaryBn } from "@/components/legal/bn-summaries";
import { siteConfig } from "@/config/site";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Cookie Policy"), description: t("The cookies Event Koi uses."), alternates: { canonical: "/cookies" } };
}

export default function CookiesPage() {
  const analytics = Boolean(process.env.CF_ANALYTICS_TOKEN);
  return (
    <ContentPage
      bnSummary={<CookiesSummaryBn />} title="Cookie Policy" updated={siteConfig.legalEffectiveDate} intro="Short version: one cookie keeps you signed in and one remembers your language. No advertising cookies, no tracking across other websites.">
      <H2 id="what">What cookies are</H2>
      <p>Cookies are small text files a website stores in your browser. They can remember things like whether you are signed in.</p>

      <H2 id="ours">Cookies we use</H2>
      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>Purpose</th>
            <th>Type</th>
            <th>Lasts</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <code>__Host-ek_session</code>
            </td>
            <td>Keeps you signed in and protects your account. Contains only a random identifier, not your personal details.</td>
            <td>Strictly necessary, first-party</td>
            <td>Until you sign out, or up to 30 days (12 hours for administrators). If you untick &ldquo;Keep me signed in&rdquo;, until you close your browser (at most one day).</td>
          </tr>
          <tr>
            <td>
              <code>ek_lang</code>
            </td>
            <td>Remembers whether you chose English or Bangla.</td>
            <td>Preference, first-party</td>
            <td>1 year</td>
          </tr>
        </tbody>
      </table>
      <p>
        Strictly necessary cookies are needed for the features you ask for, such as signing in, so they do not require consent. If you block them in your browser, you can still browse
        events but you will not be able to sign in.
      </p>

      <p>
        Your theme choice (light, dark or system) is saved in your browser&apos;s local storage under <code>ek_theme</code>, and <code>ek_welcome_seen</code> remembers that you
        closed the welcome message so it is not shown again. A per-tab marker, <code>ek_visit</code> (session storage, cleared when you close the tab), stops one visit being counted
        twice. None of these leave your device or identify you.
      </p>

      <H2 id="analytics">Analytics</H2>
      {analytics ? (
        <p>
          We use Cloudflare Web Analytics to count visits to our pages. It does not use cookies, does not use local storage, and does not track you across websites. It gives us
          aggregated numbers such as how many people visited a page.
        </p>
      ) : (
        <p>We do not currently use any analytics tools that set cookies or track you. If we add privacy-friendly, cookie-free analytics, we will update this page.</p>
      )}
      <p>Event pages count views and registration clicks on our own servers, once per person, using a one-way hash of your IP address and browser instead of a cookie. See our Privacy Policy for details.</p>

      <H2 id="third">Other websites</H2>
      <p>
        When you follow a link to a registration form, map, or social network, that website may set its own cookies. Their cookie and privacy policies apply. Share buttons on Event Koi are
        plain links, so Facebook, WhatsApp and LinkedIn do not load anything on our pages until you click them.
      </p>

      <H2 id="control">Controlling cookies</H2>
      <p>You can delete or block cookies in your browser settings. Signing out removes our session cookie.</p>
      <p>
        More about how we handle personal data: <Link href="/privacy">Privacy Policy</Link>.
      </p>
    </ContentPage>
  );
}
