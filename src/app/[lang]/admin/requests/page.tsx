import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Inbox } from "lucide-react";
import { getT } from "@/i18n/server";
import { Badge, Card, EmptyState, PageHeader, Skeleton } from "@/components/ui/misc";
import { AccountDeletionDecisionForm, RemovalDecisionForm } from "@/components/forms/admin-forms";
import { requireAdmin } from "@/server/auth/session";
import { adminListAccountDeletionRequests, adminListRemovalRequests } from "@/server/services/admin";
import { formatDateTime, formatEventWhen } from "@/lib/datetime";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Requests") };
}

export default function RequestsPage() {
  return (
    <>
      <PageHeader
        title="Requests"
        description="Organizers cannot delete their events, unpublish them after 24 hours, or delete an account that has events without your approval. This stops someone from collecting fees and then removing the evidence."
      />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Content />
      </Suspense>
    </>
  );
}

async function Content() {
  await connection();
  await requireAdmin("/admin/requests");
  const [{ t, lang }, events, accounts] = await Promise.all([getT(), adminListRemovalRequests(), adminListAccountDeletionRequests()]);
  return (
    <div className="space-y-10">
      <section>
        <h2 className="mb-3 text-lg font-semibold text-ink">{t("Events")}</h2>
        {events.length === 0 ? (
          <EmptyState icon={<Inbox className="size-8" />} title="No event requests" />
        ) : (
          <ul className="space-y-4">
            {events.map((e) => (
              <li key={e.id}>
                <Card className="p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="flex flex-wrap items-center gap-2">
                      <Badge tone="red">{e.removalRequest?.kind === "delete" ? "Delete" : "Unpublish"}</Badge>
                      <Link href={`/events/${e.slug}`} className="font-semibold text-ink hover:text-brand-700">
                        {e.title}
                      </Link>
                    </span>
                    <span className="text-xs text-slate-500">{t("Requested {date}", { date: formatDateTime(e.removalRequest?.at, lang) })}</span>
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
                  <p className="mt-1 text-sm">
                    <Link href={`/admin/events/${e.id}/history`} className="font-medium text-brand-700 hover:underline">
                      {t("Edit history")}
                    </Link>
                  </p>
                  <p className="mt-3 text-sm font-medium text-slate-700">{t("Reason given:")}</p>
                  <p className="mt-1 whitespace-pre-line rounded-lg bg-slate-50 p-3 text-sm text-slate-700">{e.removalRequest?.reason || t("No reason given.")}</p>
                  <div className="mt-4">
                    <RemovalDecisionForm id={e.id} kind={e.removalRequest?.kind ?? "delete"} />
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-1 text-lg font-semibold text-ink">{t("Account deletions")}</h2>
        <p className="mb-3 text-sm text-slate-600">{t("Approving deletes the account and all of its events. If something looks like a scam, decline and suspend or ban the account instead, so the events stay as evidence.")}</p>
        {accounts.length === 0 ? (
          <EmptyState icon={<Inbox className="size-8" />} title="No account deletion requests" />
        ) : (
          <ul className="space-y-4">
            {accounts.map((u) => (
              <li key={u.id}>
                <Card className="p-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <Link href={`/admin/users/${u.id}`} className="font-semibold text-ink hover:text-brand-700">
                      {u.name} <span className="font-normal text-slate-500">@{u.username}</span>
                    </Link>
                    <span className="text-xs text-slate-500">{t("Requested {date}", { date: formatDateTime(u.deletionRequestedAt, lang) })}</span>
                  </div>
                  <p className="mt-1 text-sm text-slate-600">{t("{events} events, {live} live now", { events: u.events, live: u.liveEvents })}</p>
                  <p className="mt-3 text-sm font-medium text-slate-700">{t("Reason given:")}</p>
                  <p className="mt-1 whitespace-pre-line rounded-lg bg-slate-50 p-3 text-sm text-slate-700">{u.deletionReason || t("No reason given.")}</p>
                  <div className="mt-4">
                    <AccountDeletionDecisionForm id={u.id} />
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
