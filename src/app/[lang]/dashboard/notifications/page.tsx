import type { Metadata } from "next";
import { getT } from "@/i18n/server";
import { notificationBody } from "@/lib/notification-text";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Bell, Check } from "lucide-react";
import { Card, EmptyState, PageHeader, Skeleton } from "@/components/ui/misc";
import { requireUser } from "@/server/auth/session";
import { listNotifications } from "@/server/services/account";
import { markAllNotificationsReadAction, markNotificationReadAction } from "@/actions/account";
import { formatDateTime, relativeTime } from "@/lib/datetime";
import { buttonClass } from "@/components/ui/button";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Notifications") };
}

export default function NotificationsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-80 w-full" />}>
      <Content />
    </Suspense>
  );
}

async function Content() {
  const { t, lang } = await getT();
  await connection();
  const user = await requireUser("/dashboard/notifications");
  const items = await listNotifications(user.id, 100);
  const now = new Date();
  const unread = items.filter((n) => !n.readAt).length;
  return (
    <>
      <PageHeader
        title="Notifications"
        description="Replies, moderation updates and announcements. Notifications are kept for 6 months."
        actions={
          unread > 0 ? (
            <form action={markAllNotificationsReadAction}>
              <button className={buttonClass("outline", "sm")}>
                <Check className="size-4" aria-hidden /> {t("Mark all as read")}</button>
            </form>
          ) : undefined
        }
      />
      {items.length === 0 ? (
        <EmptyState icon={<Bell className="size-8" />} title="You are all caught up">
          We will let you know when organizers reply or something needs your attention.
        </EmptyState>
      ) : (
        <Card>
          <ul className="divide-y divide-line">
            {items.map((n) => (
              <li key={n.id} className={`flex items-start gap-3 px-5 py-4 ${n.readAt ? "" : "bg-brand-50/40"}`}>
                <span className={`mt-1.5 size-2 shrink-0 rounded-full ${n.readAt ? "bg-slate-200" : "bg-brand-600"}`} aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-ink">{n.link ? <Link href={n.link} className="hover:underline">{t(n.title)}</Link> : t(n.title)}</p>
                  <p className="mt-0.5 whitespace-pre-line text-sm text-slate-600">{notificationBody(t, n.body)}</p>
                  <p className="mt-1 text-xs text-slate-400" title={formatDateTime(n.createdAt, lang)}>
                    {relativeTime(n.createdAt, now, lang)}
                  </p>
                </div>
                {!n.readAt && (
                  <form action={markNotificationReadAction}>
                    <input type="hidden" name="id" value={n.id} />
                    <button className="rounded-md px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100" aria-label={t("Mark “{title}” as read", { title: t(n.title) })}>
                      {t("Mark read")}</button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}
