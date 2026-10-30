import type { Metadata } from "next";
import { Bell, Heart, LayoutDashboard, MessageCircleQuestion, Settings } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/shell";

export const metadata: Metadata = { title: { default: "Dashboard", template: "%s | Event Koi" }, robots: { index: false } };

export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return (
    <DashboardShell
      title="My account"
      nav={[
        { href: "/dashboard", label: "Overview", icon: <LayoutDashboard />, exact: true },
        { href: "/dashboard/saved", label: "Saved events", icon: <Heart /> },
        { href: "/dashboard/questions", label: "My questions", icon: <MessageCircleQuestion /> },
        { href: "/dashboard/notifications", label: "Notifications", icon: <Bell /> },
        { href: "/dashboard/settings", label: "Settings", icon: <Settings /> },
      ]}
    >
      {children}
    </DashboardShell>
  );
}
