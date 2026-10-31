import type { Metadata } from "next";
import { getT } from "@/i18n/server";
import { msg } from "@/i18n/translate";
import { Bell, Heart, LayoutDashboard, MessageCircleQuestion, Settings } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/shell";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: { default: t("Dashboard"), template: `%s | ${t("Event Koi")}` }, robots: { index: false } };
}

export default function DashboardLayout({ children }: LayoutProps<"/[lang]/dashboard">) {
  return (
    <DashboardShell
      title={msg("My account")}
      nav={[
        { href: "/dashboard", label: msg("Overview"), icon: <LayoutDashboard />, exact: true },
        { href: "/dashboard/saved", label: msg("Saved events"), icon: <Heart /> },
        { href: "/dashboard/questions", label: msg("My questions"), icon: <MessageCircleQuestion /> },
        { href: "/dashboard/notifications", label: msg("Notifications"), icon: <Bell /> },
        { href: "/dashboard/settings", label: msg("Settings"), icon: <Settings /> },
      ]}
    >
      {children}
    </DashboardShell>
  );
}
