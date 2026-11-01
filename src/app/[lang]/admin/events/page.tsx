import type { Metadata } from "next";
import { getT } from "@/i18n/server";
import Link from "next/link";
import Form from "next/form";
import { Suspense } from "react";
import { connection } from "next/server";
import { Badge, Card, EmptyState, PageHeader, Skeleton } from "@/components/ui/misc";
import { Pagination } from "@/components/ui/pagination";
import { EventModerationForms } from "@/components/forms/admin-forms";
import { requireAdmin } from "@/server/auth/session";
import { adminListEvents } from "@/server/services/admin";
import { formatNumber, formatShortDate } from "@/lib/datetime";
import { Flag } from "lucide-react";
import { controlClass } from "@/components/ui/styles";
import { buttonClass } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Events") };
}

export default function AdminEventsPage({ searchParams }: PageProps<"/[lang]/admin/events">) {
  return (
    <>
      <PageHeader title="Events" description="Search, suspend or remove listings." />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/[lang]/admin/events">["searchParams"] }) {
  const { t, lang } = await getT();
  await connection();
  await requireAdmin("/admin/events");
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 100) : "";
  const status = typeof sp.status === "string" ? sp.status : "";
  const page = Math.max(1, Math.min(500, Number(sp.page) || 1));
  const reported = sp.reported === "1";
  const result = await adminListEvents({ q, status, page, reported });
  return (
    <>
      <Form action="/admin/events" className="mb-5 flex flex-wrap gap-2">
        <input name="q" defaultValue={q} placeholder={t("Search by title")} className={cn(controlClass, "w-64 border-line")} />
        <select name="status" defaultValue={status} className={cn(controlClass, "w-44 border-line")}>
          <option value="">{t("All statuses")}</option>
          <option value="published">{t("Published")}</option>
          <option value="draft">{t("Draft")}</option>
          <option value="suspended">{t("Suspended")}</option>
        </select>
        <label className="flex items-center gap-2 rounded-full border-2 border-line px-4 text-sm text-slate-700">
          <input type="checkbox" name="reported" value="1" defaultChecked={reported} className="size-4 accent-brand-700" />
          {t("Has open reports")}
        </label>
        <button className={buttonClass("outline")}>{t("Filter")}</button>
      </Form>
      {result.items.length === 0 ? (
        <EmptyState title="No events found" />
      ) : (
        <Card>
          <ul className="divide-y divide-line">
            {result.items.map((e) => (
              <li key={e.id} className="flex flex-wrap items-start justify-between gap-3 px-5 py-4">
                <div className="min-w-0">
                  <Link href={`/events/${e.slug}`} className="font-semibold text-ink hover:text-brand-700">
                    {e.title}
                  </Link>
                  <Badge tone={e.status === "published" ? "green" : e.status === "suspended" ? "red" : "amber"} className="ml-2 capitalize">
                    {e.status}
                  </Badge>
                  {e.totalReports > 0 && (
                    <Link href={`/admin/reports${e.openReports ? "" : "?tab=resolved"}${e.openReports ? "?" : "&"}target=${e.id}`} className="ml-2 align-middle">
                      <Badge tone={e.openReports ? "red" : "slate"}>
                        <Flag className="size-3" aria-hidden />
                        {e.openReports
                          ? t(e.openReports === 1 ? "{count} open report" : "{count} open reports", { count: formatNumber(e.openReports, lang) })
                          : t(e.totalReports === 1 ? "{count} past report" : "{count} past reports", { count: formatNumber(e.totalReports, lang) })}
                      </Badge>
                    </Link>
                  )}
                  <p className="text-sm text-slate-600">
                    {formatShortDate(e.startAt, lang)} {t("· by")}{" "}
                    {e.organizer.id ? (
                      <Link href={`/admin/users/${e.organizer.id}`} className="hover:underline">
                        @{e.organizer.username}
                      </Link>
                    ) : (
                      t("deleted user")
                    )}{" "}
                    {t("· added")}{" "}{formatShortDate(e.createdAt, lang)} ·{" "}
                    <Link href={`/admin/events/${e.id}/history`} className="font-medium text-brand-700 hover:underline">
                      {t("Edit history")}
                    </Link>
                  </p>
                </div>
                <EventModerationForms id={e.id} status={e.status} />
              </li>
            ))}
          </ul>
        </Card>
      )}
      <Pagination page={result.page} totalPages={result.totalPages} basePath="/admin/events" params={{ q, status, reported: reported ? "1" : undefined }} />
    </>
  );
}
