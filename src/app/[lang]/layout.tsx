import type { Metadata, Viewport } from "next";
import { Inter, Noto_Sans_Bengali, Plus_Jakarta_Sans } from "next/font/google";
import Script from "next/script";
import { Suspense } from "react";
import "../globals.css";
import { siteConfig } from "@/config/site";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { VerifyBanner } from "@/components/layout/verify-banner";
import { NavigationProgress } from "@/components/layout/navigation-progress";
import { Toaster } from "@/components/ui/toaster";
import { I18nProvider } from "@/i18n/client";
import { getT } from "@/i18n/server";
import { LOCALES } from "@/i18n/config";
import { THEME_SCRIPT } from "@/components/layout/theme";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"], display: "swap" });
const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"], weight: ["600", "700", "800"], display: "swap" });
const bengali = Noto_Sans_Bengali({ variable: "--font-bengali", subsets: ["bengali"], weight: ["400", "500", "600", "700"], display: "swap" });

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
    { media: "(prefers-color-scheme: light)", color: "#c2410c" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1120" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: LayoutProps<"/[lang]">) {
  const { lang, t } = await getT();
  return (
    <html lang={lang} suppressHydrationWarning className={`${inter.variable} ${jakarta.variable} ${bengali.variable} h-full antialiased`}>
      <head>
        {/* Applies the saved theme before the first paint, so there is no flash. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col">
        <I18nProvider lang={lang}>
          <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2 focus:shadow">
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
        </I18nProvider>
        {cfToken && (
          <Script src="https://static.cloudflareinsights.com/beacon.min.js" strategy="afterInteractive" data-cf-beacon={JSON.stringify({ token: cfToken })} />
        )}
      </body>
    </html>
  );
}
