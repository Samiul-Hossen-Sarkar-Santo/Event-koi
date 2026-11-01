import type { Metadata, Viewport } from "next";
import { Anek_Bangla, Big_Shoulders, Public_Sans } from "next/font/google";
import Script from "next/script";
import { Suspense } from "react";
import "../globals.css";
import { siteConfig } from "@/config/site";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { VerifyBanner } from "@/components/layout/verify-banner";
import { NavigationProgress } from "@/components/layout/navigation-progress";
import { Toaster } from "@/components/ui/toaster";
import { VisitBeacon } from "@/components/layout/visit-beacon";
import { WelcomeDialog } from "@/components/layout/welcome-dialog";
import { I18nProvider } from "@/i18n/client";
import { getT } from "@/i18n/server";
import { LOCALES } from "@/i18n/config";
import { THEME_SCRIPT } from "@/components/layout/theme";

/* Poster face for headings, a plain public sans for reading, and Anek Bangla for Bangla in both
   roles (condensed and heavy in headings, normal width in text). */
const shoulders = Big_Shoulders({ variable: "--font-shoulders", subsets: ["latin"], weight: "variable", axes: ["opsz"], display: "swap" });
const publicSans = Public_Sans({ variable: "--font-public", subsets: ["latin"], weight: "variable", display: "swap" });
const anek = Anek_Bangla({ variable: "--font-anek", subsets: ["bengali"], weight: "variable", axes: ["wdth"], display: "swap" });

const appUrl = (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");
const cfToken = process.env.CF_ANALYTICS_TOKEN;

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata(): Promise<Metadata> {
  const { lang, t } = await getT();
  return {
    metadataBase: new URL(appUrl),
    title: { default: `${siteConfig.name} | ${t("Events in Bangladesh")}`, template: `%s | ${siteConfig.shortName}` },
    description: t(siteConfig.description),
    applicationName: siteConfig.shortName,
    openGraph: {
      type: "website",
      siteName: siteConfig.name,
      locale: lang === "bn" ? "bn_BD" : siteConfig.locale,
      title: siteConfig.name,
      description: t(siteConfig.description),
    },
    twitter: { card: "summary_large_image" },
    formatDetection: { telephone: false },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f1f3ef" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1311" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: LayoutProps<"/[lang]">) {
  const { lang, t } = await getT();
  return (
    <html lang={lang} suppressHydrationWarning className={`${shoulders.variable} ${publicSans.variable} ${anek.variable} h-full antialiased`}>
      <head>
        {/* Applies the saved theme before the first paint, so there is no flash. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col">
        <I18nProvider lang={lang}>
          <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-canvas">
            {t("Skip to content")}
          </a>
          <Suspense fallback={null}>
            <NavigationProgress />
          </Suspense>
          <SiteHeader />
          <Suspense fallback={null}>
            <VerifyBanner />
          </Suspense>
          <main id="main" className="flex-1">
            {children}
          </main>
          <SiteFooter />
          <Toaster />
          <VisitBeacon />
          <WelcomeDialog />
        </I18nProvider>
        {cfToken && (
          <Script src="https://static.cloudflareinsights.com/beacon.min.js" strategy="afterInteractive" data-cf-beacon={JSON.stringify({ token: cfToken })} />
        )}
      </body>
    </html>
  );
}
