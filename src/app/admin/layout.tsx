import type { Metadata } from "next";
import { CalendarDays, Flag, LayoutDashboard, Megaphone, ScrollText, Scale, Tags, Users } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/shell";

export const metadata: Metadata = { title: { default: "Admin", template: "%s | Admin" }, robots: { index: false } };

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <DashboardShell
      title="Admin"
      nav={[
        { href: "/admin", label: "Overview", icon: <LayoutDashboard />, exact: true },
        { href: "/admin/reports", label: "Reports", icon: <Flag /> },
        { href: "/admin/events", label: "Events", icon: <CalendarDays /> },
        { href: "/admin/users", label: "Users", icon: <Users /> },
        { href: "/admin/appeals", label: "Appeals", icon: <Scale /> },
        { href: "/admin/categories", label: "Categories", icon: <Tags /> },
        { href: "/admin/announcements", label: "Announcements", icon: <Megaphone /> },
        { href: "/admin/audit", label: "Audit log", icon: <ScrollText /> },
      ]}
    >
      {children}
    </DashboardShell>
  );
}
