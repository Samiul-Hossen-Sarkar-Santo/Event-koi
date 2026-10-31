import type { Metadata } from "next";
import { getT } from "@/i18n/server";
import { Suspense } from "react";
import { connection } from "next/server";
import { Badge, Card, CardHeader, PageHeader, Skeleton } from "@/components/ui/misc";
import { CategoryForm, ModerateCategoryForm } from "@/components/forms/admin-forms";
import { CategoryIcon } from "@/components/events/category-icon";
import { requireAdmin } from "@/server/auth/session";
import { listAllCategories } from "@/server/services/categories";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Categories") };
}

export default function AdminCategoriesPage() {
  return (
    <>
      <PageHeader title="Categories" description="Organizers choose from active categories. Inactive ones stay on old events but cannot be picked." />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Content />
      </Suspense>
    </>
  );
}

async function Content() {
  const { t } = await getT();
  await connection();
  await requireAdmin("/admin/categories");
  const all = await listAllCategories();
  const pending = all.filter((c) => c.status === "pending");
  const approved = all.filter((c) => c.status === "approved");
  return (
    <div className="space-y-6">
      {pending.length > 0 && (
        <Card>
          <CardHeader title="Suggestions from organizers" description="Approving makes the category available right away. You can rename it afterwards." />
          <ul className="divide-y divide-line">
            {pending.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                <div>
                  <p className="font-medium text-ink">{c.name}</p>
                  {c.description && <p className="text-sm text-slate-600">{c.description}</p>}
                </div>
                <ModerateCategoryForm id={c.id} />
              </li>
            ))}
          </ul>
        </Card>
      )}
      <Card>
        <CardHeader title="Add a category" />
        <div className="p-5">
          <CategoryForm />
        </div>
      </Card>
      <Card>
        <CardHeader title={`Categories (${approved.length})`} />
        <ul className="divide-y divide-line">
          {approved.map((c) => (
            <li key={c.id} className="px-5 py-4">
              <details>
                <summary className="flex cursor-pointer list-none items-center gap-3 [&::-webkit-details-marker]:hidden">
                  <span className="flex size-8 items-center justify-center rounded-lg" style={{ background: `${c.color}1a`, color: c.color }}>
                    <CategoryIcon icon={c.icon} className="size-4" />
                  </span>
                  <span className="font-medium text-ink">{t(c.name)}</span>
                  <span className="text-xs text-slate-500">/{c.slug}</span>
                  <span className="text-xs text-slate-500">{t((c.eventCount ?? 0) === 1 ? "{count} event" : "{count} events", { count: c.eventCount ?? 0 })}</span>
                  {!c.isActive && <Badge>Inactive</Badge>}
                  <span className="ml-auto text-sm text-brand-700">{t("Edit")}</span>
                </summary>
                <div className="mt-4">
                  <CategoryForm category={c} />
                </div>
              </details>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
