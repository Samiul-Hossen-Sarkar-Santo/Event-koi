import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Flag } from "lucide-react";
import { Badge, Card, EmptyState, PageHeader, Pagination, Skeleton } from "@/components/ui/misc";
import { DeleteQuestionForm, EventModerationForms, ResolveReportForm } from "@/components/forms/admin-forms";
import { requireAdmin } from "@/server/auth/session";
import { adminListReports } from "@/server/services/admin";
import { formatDateTime } from "@/lib/datetime";
import { REPORT_REASON_LABELS } from "@/lib/constants";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Reports" };

const TABS = ["open", "resolved", "dismissed"] as const;

export default function ReportsPage({ searchParams }: PageProps<"/admin/reports">) {
  return (
    <>
      <PageHeader title="Reports" description="Oldest first. Resolving a report also closes other open reports about the same item." />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/admin/reports">["searchParams"] }) {
  await connection();
  await requireAdmin("/admin/reports");
  const sp = await searchParams;
  const tab = TABS.find((t) => t === sp.tab) ?? "open";
  const page = Math.max(1, Number(sp.page) || 1);
  const result = await adminListReports(tab, page);
  return (
    <>
      <nav className="mb-5 flex gap-1 border-b border-line" aria-label="Report status">
        {TABS.map((t) => (
          <Link key={t} href={t === "open" ? "/admin/reports" : `/admin/reports?tab=${t}`} aria-current={tab === t ? "page" : undefined} className={cn("-mb-px border-b-2 px-4 py-2 text-sm font-medium capitalize", tab === t ? "border-brand-700 text-brand-800" : "border-transparent text-slate-600 hover:text-ink")}>
            {t}
          </Link>
        ))}
      </nav>
      {result.items.length === 0 ? (
        <EmptyState icon={<Flag className="size-8" />} title={tab === "open" ? "No open reports" : "Nothing here"} />
      ) : (
        <ul className="space-y-4">
          {result.items.map((r) => (
            <li key={r.id}>
              <Card className="p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge className="capitalize">{r.targetType}</Badge>
                  <Badge tone="red">{REPORT_REASON_LABELS[r.reason]}</Badge>
                  <span className="text-xs text-slate-500">{formatDateTime(r.createdAt)}</span>
                </div>
                <p className="mt-2 font-semibold text-ink">{r.targetLink ? <Link href={r.targetLink} className="hover:text-brand-700">{r.targetLabel}</Link> : r.targetLabel}</p>
                {r.details && <p className="mt-1 whitespace-pre-line text-sm text-slate-700">{r.details}</p>}
                <p className="mt-1 text-xs text-slate-500">
                  Reported by {r.reporter ? <Link href={`/admin/users/${r.reporter.id}`} className="hover:underline">@{r.reporter.username}</Link> : "a deleted account"}
                </p>
                {tab === "open" ? (
                  <div className="mt-4 space-y-3 border-t border-line pt-4">
                    {r.targetType === "event" && r.targetLink && <EventModerationForms id={r.targetId} status="published" />}
                    {r.targetType === "question" && <DeleteQuestionForm id={r.targetId} />}
                    <ResolveReportForm id={r.id} />
                  </div>
                ) : (
                  r.resolutionNote && <p className="mt-3 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">Note: {r.resolutionNote}</p>
                )}
              </Card>
            </li>
          ))}
        </ul>
      )}
      <Pagination page={result.page} totalPages={result.totalPages} basePath="/admin/reports" params={{ tab: tab === "open" ? undefined : tab }} />
    </>
  );
}
