import type { Metadata } from "next";
import { getT } from "@/i18n/server";
import { msg } from "@/i18n/translate";
import { CalendarDays, CalendarPlus, Handshake, LayoutDashboard, MessageCircleQuestion } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/shell";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: { default: t("Organizer studio"), template: `%s | ${t("Organizer studio")}` }, robots: { index: false } };
}

export default function OrganizerLayout({ children }: LayoutProps<"/[lang]/organizer">) {
  return (
    <DashboardShell
      title={msg("Organizer studio")}
      nav={[
        { href: "/organizer", label: msg("Overview"), icon: <LayoutDashboard />, exact: true },
        { href: "/organizer/events", label: msg("My events"), icon: <CalendarDays />, exact: true },
        { href: "/organizer/events/new", label: msg("Post an event"), icon: <CalendarPlus /> },
        { href: "/organizer/questions", label: msg("Questions"), icon: <MessageCircleQuestion /> },
        { href: "/organizer/inquiries", label: msg("Sponsor inquiries"), icon: <Handshake /> },
      ]}
    >
      {children}
    </DashboardShell>
  );
}
