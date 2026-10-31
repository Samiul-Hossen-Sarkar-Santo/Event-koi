import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { History } from "lucide-react";
import { getT } from "@/i18n/server";
import { Card, EmptyState, PageHeader, Skeleton } from "@/components/ui/misc";
import { Pagination } from "@/components/ui/pagination";
import { requireAdmin } from "@/server/auth/session";
import { adminListRecentRevisions } from "@/server/services/admin";
import { formatDateTime } from "@/lib/datetime";
import { EVENT_FIELD_LABELS } from "@/lib/constants";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Event edits") };
}

export default function EditsPage({ searchParams }: PageProps<"/[lang]/admin/edits">) {
  return (
    <>
      <PageHeader title="Event edits" description="Every change organizers save, newest first. Open an event's full history to compare old and new values." />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/[lang]/admin/edits">["searchParams"] }) {
  await connection();
  await requireAdmin("/admin/edits");
  const [sp, { t, lang }] = await Promise.all([searchParams, getT()]);
  const page = Math.max(1, Math.min(500, Number(sp.page) || 1));
  const result = await adminListRecentRevisions(page);
  if (!result.items.length) return <EmptyState icon={<History className="size-8" />} title="No edits yet" />;
  return (
    <>
      <Card>
        <ul className="divide-y divide-line">
          {result.items.map((r) => (
            <li key={r.id} className="flex flex-wrap items-start justify-between gap-3 px-5 py-4">
              <div className="min-w-0">
                <p className="font-semibold text-ink">
                  {r.event.slug ? (
                    <Link href={`/events/${r.event.slug}`} className="hover:text-brand-700">
                      {r.event.title}
                    </Link>
                  ) : (
                    <>
                      {r.event.title} <span className="text-xs font-normal text-red-700">({t("deleted")})</span>
                    </>
                  )}
                </p>
                <p className="text-sm text-slate-600">
                  {formatDateTime(r.at, lang)}
                  {r.editor && (
                    <>
                      {" · "}
                      <Link href={`/admin/users/${r.editor.id}`} className="hover:underline">
                        @{r.editor.username}
                      </Link>
                    </>
                  )}
                </p>
                <p className="mt-1 text-sm text-slate-700">{t("Changed: {fields}", { fields: r.changes.map((c) => t(EVENT_FIELD_LABELS[c.field] ?? c.field)).join(", ") })}</p>
              </div>
              <Link href={`/admin/events/${r.event.id}/history`} className="shrink-0 text-sm font-medium text-brand-700 hover:underline">
                {t("Full history")}
              </Link>
            </li>
          ))}
        </ul>
      </Card>
      <Pagination page={result.page} totalPages={result.totalPages} basePath="/admin/edits" />
    </>
  );
}
