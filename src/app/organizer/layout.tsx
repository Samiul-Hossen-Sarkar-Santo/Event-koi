import type { Metadata } from "next";
import { CalendarDays, CalendarPlus, Handshake, LayoutDashboard, MessageCircleQuestion } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/shell";

export const metadata: Metadata = { title: { default: "Organizer studio", template: "%s | Organizer studio" }, robots: { index: false } };

export default function OrganizerLayout({ children }: LayoutProps<"/organizer">) {
  return (
    <DashboardShell
      title="Organizer studio"
      nav={[
        { href: "/organizer", label: "Overview", icon: <LayoutDashboard />, exact: true },
        { href: "/organizer/events", label: "My events", icon: <CalendarDays />, exact: true },
        { href: "/organizer/events/new", label: "Post an event", icon: <CalendarPlus /> },
        { href: "/organizer/questions", label: "Questions", icon: <MessageCircleQuestion /> },
        { href: "/organizer/inquiries", label: "Sponsor inquiries", icon: <Handshake /> },
      ]}
    >
      {children}
    </DashboardShell>
  );
}
