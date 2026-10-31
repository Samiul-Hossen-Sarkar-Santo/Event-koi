import type { Metadata } from "next";
import { getT } from "@/i18n/server";
import { APPEAL_STATUS_LABELS } from "@/lib/constants";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Scale } from "lucide-react";
import { Badge, Card, EmptyState, PageHeader, Skeleton } from "@/components/ui/misc";
import { AppealDecisionForm } from "@/components/forms/admin-forms";
import { requireAdmin } from "@/server/auth/session";
import { adminListAppeals } from "@/server/services/admin";
import { formatDateTime } from "@/lib/datetime";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Appeals") };
}
const TABS = ["pending", "approved", "rejected"] as const;

export default function AppealsPage({ searchParams }: PageProps<"/[lang]/admin/appeals">) {
  return (
    <>
      <PageHeader title="Appeals" description="Ideally reviewed by a different admin than the one who made the original decision." />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/[lang]/admin/appeals">["searchParams"] }) {
  const { t, lang } = await getT();
  await connection();
  await requireAdmin("/admin/appeals");
  const sp = await searchParams;
  const tab = TABS.find((k) => k === sp.tab) ?? "pending";
  const items = await adminListAppeals(tab);
  return (
    <>
      <nav className="mb-5 flex gap-1 border-b border-line" aria-label={t("Appeal status")}>
        {TABS.map((k) => (
          <Link key={k} href={k === "pending" ? "/admin/appeals" : `/admin/appeals?tab=${k}`} aria-current={tab === k ? "page" : undefined} className={cn("-mb-px border-b-2 px-4 py-2 text-sm font-medium", tab === k ? "border-brand-700 text-brand-800" : "border-transparent text-slate-600 hover:text-ink")}>
            {t(APPEAL_STATUS_LABELS[k])}
          </Link>
        ))}
      </nav>
      {items.length === 0 ? (
        <EmptyState icon={<Scale className="size-8" />} title="No appeals here" />
      ) : (
        <ul className="space-y-4">
          {items.map((a) => (
            <li key={a.id}>
              <Card className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-ink">
                    {a.user.id ? <Link href={`/admin/users/${a.user.id}`} className="hover:text-brand-700">{a.user.name}</Link> : a.user.name}{" "}
                    <span className="text-sm font-normal text-slate-500">
                      @{a.user.username} &middot; {a.user.email}
                    </span>
                  </p>
                  <Badge tone={a.user.status === "banned" ? "red" : a.user.status === "suspended" ? "amber" : "green"} className="capitalize">
                    {a.user.status}
                  </Badge>
                </div>
                {a.user.statusReason && <p className="mt-1 text-sm text-slate-600">{t("Original reason:")}{" "}{a.user.statusReason}</p>}
                <p className="mt-3 whitespace-pre-line rounded-lg bg-slate-50 p-3 text-sm text-slate-800">{a.message}</p>
                <p className="mt-1 text-xs text-slate-500">{t("Submitted")}{" "}{formatDateTime(a.createdAt, lang)}</p>
                {tab === "pending" ? (
                  <div className="mt-4 border-t border-line pt-4">
                    <AppealDecisionForm id={a.id} />
                  </div>
                ) : (
                  a.response && <p className="mt-3 text-sm text-slate-700">{t("Response:")}{" "}{a.response}</p>
                )}
              </Card>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
