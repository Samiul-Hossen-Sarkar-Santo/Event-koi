import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Trash2 } from "lucide-react";
import { getT } from "@/i18n/server";
import { Card, EmptyState, PageHeader, Skeleton } from "@/components/ui/misc";
import { DeletionDecisionForm } from "@/components/forms/admin-forms";
import { requireAdmin } from "@/server/auth/session";
import { adminListDeletionRequests } from "@/server/services/admin";
import { formatDateTime, formatEventWhen } from "@/lib/datetime";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Deletion requests") };
}

export default function DeletionRequestsPage() {
  return (
    <>
      <PageHeader title="Deletion requests" description="Organizers cannot delete their own events. Approving deletes the event for good; either way the organizer gets a notification." />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Content />
      </Suspense>
    </>
  );
}

async function Content() {
  await connection();
  await requireAdmin("/admin/deletions");
  const [{ t, lang }, items] = await Promise.all([getT(), adminListDeletionRequests()]);
  if (!items.length) return <EmptyState icon={<Trash2 className="size-8" />} title="No deletion requests" />;
  return (
    <ul className="space-y-4">
      {items.map((e) => (
        <li key={e.id}>
          <Card className="p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <Link href={`/events/${e.slug}`} className="font-semibold text-ink hover:text-brand-700">
                {e.title}
              </Link>
              <span className="text-xs text-slate-500">{t("Requested {date}", { date: formatDateTime(e.deletionRequestedAt, lang) })}</span>
            </div>
            <p className="mt-1 text-sm text-slate-600">
              {formatEventWhen(e.startAt, e.endAt, lang)} · {e.organizer.organization || e.organizer.name}
              {e.organizer.username && (
                <>
                  {" "}
                  (<Link href={`/o/${e.organizer.username}`} className="hover:underline">@{e.organizer.username}</Link>)
                </>
              )}
            </p>
            <p className="mt-3 text-sm font-medium text-slate-700">{t("Reason given:")}</p>
            <p className="mt-1 whitespace-pre-line rounded-lg bg-slate-50 p-3 text-sm text-slate-700">{e.deletionReason || t("No reason given.")}</p>
            <div className="mt-4">
              <DeletionDecisionForm id={e.id} />
            </div>
          </Card>
        </li>
      ))}
    </ul>
  );
}
