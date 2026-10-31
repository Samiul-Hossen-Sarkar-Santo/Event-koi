import type { Metadata } from "next";
import { getT } from "@/i18n/server";
import { msg } from "@/i18n/translate";
import { CalendarDays, Flag, LayoutDashboard, Megaphone, ScrollText, Scale, History, Inbox, Tags, Users } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/shell";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: { default: t("Admin"), template: `%s | ${t("Admin")}` }, robots: { index: false } };
}

export default function AdminLayout({ children }: LayoutProps<"/[lang]/admin">) {
  return (
    <DashboardShell
      title={msg("Admin")}
      nav={[
        { href: "/admin", label: msg("Overview"), icon: <LayoutDashboard />, exact: true },
        { href: "/admin/reports", label: msg("Reports"), icon: <Flag /> },
        { href: "/admin/events", label: msg("Events"), icon: <CalendarDays /> },
        { href: "/admin/requests", label: msg("Requests"), icon: <Inbox /> },
        { href: "/admin/edits", label: msg("Event edits"), icon: <History /> },
        { href: "/admin/users", label: msg("Users"), icon: <Users /> },
        { href: "/admin/appeals", label: msg("Appeals"), icon: <Scale /> },
        { href: "/admin/categories", label: msg("Categories"), icon: <Tags /> },
        { href: "/admin/announcements", label: msg("Announcements"), icon: <Megaphone /> },
        { href: "/admin/audit", label: msg("Audit log"), icon: <ScrollText /> },
      ]}
    >
      {children}
    </DashboardShell>
  );
}
