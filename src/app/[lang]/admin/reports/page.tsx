import type { Metadata } from "next";
import { getT } from "@/i18n/server";
import { REPORT_STATUS_LABELS } from "@/lib/constants";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Flag } from "lucide-react";
import { Badge, Card, EmptyState, PageHeader, Skeleton } from "@/components/ui/misc";
import { Pagination } from "@/components/ui/pagination";
import { DeleteQuestionForm, EventModerationForms, ResolveReportForm } from "@/components/forms/admin-forms";
import { requireAdmin } from "@/server/auth/session";
import { adminListReports } from "@/server/services/admin";
import { formatDateTime } from "@/lib/datetime";
import { REPORT_REASON_LABELS } from "@/lib/constants";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Reports") };
}

const TABS = ["open", "resolved", "dismissed"] as const;

export default function ReportsPage({ searchParams }: PageProps<"/[lang]/admin/reports">) {
  return (
    <>
      <PageHeader title="Reports" description="Oldest first. Resolving a report also closes other open reports about the same item." />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/[lang]/admin/reports">["searchParams"] }) {
  const { t, lang } = await getT();
  await connection();
  await requireAdmin("/admin/reports");
  const sp = await searchParams;
  const tab = TABS.find((k) => k === sp.tab) ?? "open";
  const page = Math.max(1, Number(sp.page) || 1);
  const target = typeof sp.target === "string" && /^[a-f0-9]{24}$/.test(sp.target) ? sp.target : undefined;
  const result = await adminListReports(tab, page, target);
  return (
    <>
      <nav className="mb-5 flex gap-1 border-b border-line" aria-label={t("Report status")}>
        {TABS.map((k) => (
          <Link key={k} href={`/admin/reports${k === "open" ? "" : `?tab=${k}`}${target ? `${k === "open" ? "?" : "&"}target=${target}` : ""}`} aria-current={tab === k ? "page" : undefined} className={cn("-mb-px border-b-2 px-4 py-2 text-sm font-medium", tab === k ? "border-brand-700 text-brand-800" : "border-transparent text-slate-600 hover:text-ink")}>
            {t(REPORT_STATUS_LABELS[k])}
          </Link>
        ))}
      </nav>
      {target && (
        <p className="mb-4 text-sm text-slate-600">
          {t("Showing reports about one item.")}{" "}
          <Link href={`/admin/reports${tab === "open" ? "" : `?tab=${tab}`}`} className="font-medium text-brand-700 hover:underline">
            {t("Show all reports")}
          </Link>
        </p>
      )}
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
                  <span className="text-xs text-slate-500">{formatDateTime(r.createdAt, lang)}</span>
                </div>
                <p className="mt-2 font-semibold text-ink">{r.targetLink ? <Link href={r.targetLink} className="hover:text-brand-700">{r.targetLabel}</Link> : r.targetLabel}</p>
                {r.details && <p className="mt-1 whitespace-pre-line text-sm text-slate-700">{r.details}</p>}
                <p className="mt-1 text-xs text-slate-500">
                  {t("Reported by")}{" "}{r.reporter ? <Link href={`/admin/users/${r.reporter.id}`} className="hover:underline">@{r.reporter.username}</Link> : "a deleted account"}
                </p>
                {tab === "open" ? (
                  <div className="mt-4 space-y-3 border-t border-line pt-4">
                    {r.targetType === "event" && r.targetLink && <EventModerationForms id={r.targetId} status="published" />}
                    {r.targetType === "question" && <DeleteQuestionForm id={r.targetId} />}
                    <ResolveReportForm id={r.id} />
                  </div>
                ) : (
                  r.resolutionNote && <p className="mt-3 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">{t("Note:")}{" "}{r.resolutionNote}</p>
                )}
              </Card>
            </li>
          ))}
        </ul>
      )}
      <Pagination page={result.page} totalPages={result.totalPages} basePath="/admin/reports" params={{ tab: tab === "open" ? undefined : tab, target }} />
    </>
  );
}
