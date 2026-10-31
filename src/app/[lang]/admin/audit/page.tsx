import type { Metadata } from "next";
import { getT } from "@/i18n/server";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Card, EmptyState, PageHeader, Skeleton } from "@/components/ui/misc";
import { Pagination } from "@/components/ui/pagination";
import { requireAdmin } from "@/server/auth/session";
import { listAudit } from "@/server/services/admin";
import { formatDateTime } from "@/lib/datetime";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Audit log") };
}

export default function AuditPage({ searchParams }: PageProps<"/[lang]/admin/audit">) {
  return (
    <>
      <PageHeader title="Audit log" description="Moderation and security events. Entries are kept for 12 months." />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/[lang]/admin/audit">["searchParams"] }) {
  const { t, lang } = await getT();
  await connection();
  await requireAdmin("/admin/audit");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const result = await listAudit(page, 50);
  if (!result.items.length) return <EmptyState title="No entries yet" />;
  return (
    <>
      <Card className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-5 py-2 font-medium">{t("When")}</th>
              <th className="px-3 py-2 font-medium">{t("Who")}</th>
              <th className="px-3 py-2 font-medium">{t("Action")}</th>
              <th className="px-5 py-2 font-medium">{t("Details")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {result.items.map((l) => (
              <tr key={l.id} className="align-top">
                <td className="whitespace-nowrap px-5 py-2.5 text-slate-600">{formatDateTime(l.createdAt, lang)}</td>
                <td className="whitespace-nowrap px-3 py-2.5">{l.actor ? <Link href={`/admin/users/${l.actor.id}`} className="hover:underline">@{l.actor.username}</Link> : <span className="text-slate-500">{t("System")}</span>}</td>
                <td className="whitespace-nowrap px-3 py-2.5 font-mono text-xs text-slate-600">{l.action}</td>
                <td className="px-5 py-2.5 text-slate-700">
                  {l.summary}
                  {l.ip && <span className="ml-2 text-xs text-slate-400">{l.ip}</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      <Pagination page={result.page} totalPages={result.totalPages} basePath="/admin/audit" />
    </>
  );
}
