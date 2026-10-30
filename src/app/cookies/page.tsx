import type { Metadata } from "next";
import Link from "next/link";
import { ContentPage, H2 } from "@/components/layout/content-page";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = { title: "Cookie Policy", description: "The cookies Event Koi uses.", alternates: { canonical: "/cookies" } };

export default function CookiesPage() {
  const analytics = Boolean(process.env.CF_ANALYTICS_TOKEN);
  return (
    <ContentPage title="Cookie Policy" updated={siteConfig.legalEffectiveDate} intro="Short version: we use a single cookie to keep you signed in. No advertising cookies, no tracking across other websites.">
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
            <td>Until you sign out, or up to 30 days (12 hours for administrators)</td>
          </tr>
        </tbody>
      </table>
      <p>
        Strictly necessary cookies are needed for the features you ask for, such as signing in, so they do not require consent. If you block them in your browser, you can still browse
        events but you will not be able to sign in.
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
      <p>Event pages count views and registration clicks on our own servers. These counts are anonymous totals and do not use cookies.</p>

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
