import type { Metadata } from "next";
import { getT } from "@/i18n/server";
import { ContentPage, H2 } from "@/components/layout/content-page";
import { CopyrightSummaryBn } from "@/components/legal/bn-summaries";
import { publicSettings } from "@/server/env";
import { siteConfig } from "@/config/site";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Copyright and Takedown Policy"), description: t("How to report content that infringes your rights on Event Koi."), alternates: { canonical: "/copyright" } };
}

export default function CopyrightPage() {
  const { contactEmail } = publicSettings();
  return (
    <ContentPage
      bnSummary={<CopyrightSummaryBn />}
      title="Copyright and Takedown Policy"
      updated={siteConfig.legalEffectiveDate}
      intro="We respect the rights of creators and brand owners. If something on Event Koi uses your work, logo or name without permission, tell us and we will act quickly."
    >
      <H2 id="scope">What this covers</H2>
      <ul>
        <li>Copyright: photos, posters, artwork, text and other creative works.</li>
        <li>Trademarks and brands: logos and names of companies, clubs and institutions.</li>
        <li>Impersonation: someone posing as you or your organization.</li>
        <li>Images of you used without your permission.</li>
      </ul>

      <H2 id="notice">How to send a takedown notice</H2>
      <p>
        Email <a href={`mailto:${contactEmail}?subject=Takedown%20notice`}>{contactEmail}</a> with the subject &ldquo;Takedown notice&rdquo; and include:
      </p>
      <ol>
        <li>your name and contact details, and who you represent if you act for someone else;</li>
        <li>a description of the work, trademark or right you believe is being infringed, with a link to the original if possible;</li>
        <li>the exact Event Koi page link(s) and which part of each page is the problem;</li>
        <li>a statement that you believe in good faith that the use is not authorised by the rights owner or the law;</li>
        <li>a statement that the information in your notice is accurate and that you are the rights owner or authorised to act for them;</li>
        <li>your full name as a signature.</li>
      </ol>
      <p>We usually respond within 3 working days. Clearly infringing content will be removed or hidden while we review, and we will tell the person who posted it.</p>

      <H2 id="counter">If your content was removed</H2>
      <p>
        If your content was removed after a notice and you believe it was a mistake, or that you have the right to use the material, reply to the email we sent you with an explanation
        and any evidence, such as a licence or permission. We may share your response with the person who sent the notice. If they do not take further action, we may restore the content.
      </p>

      <H2 id="repeat">Repeat infringers</H2>
      <p>We suspend or ban accounts that repeatedly post infringing content.</p>

      <H2 id="false">False notices</H2>
      <p>
        Sending a notice that you know is false can harm others and may have legal consequences. Please check that the use is not permitted, for example as fair dealing for reporting,
        criticism or review, before sending a notice.
      </p>

      <H2 id="law">Applicable law</H2>
      <p>We handle notices in line with the copyright and trademark laws of Bangladesh. This process does not prevent you from taking any action available to you under the law.</p>
    </ContentPage>
  );
}
