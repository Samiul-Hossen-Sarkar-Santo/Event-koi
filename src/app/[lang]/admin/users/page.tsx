import type { Metadata } from "next";
import { getT } from "@/i18n/server";
import Link from "next/link";
import Form from "next/form";
import { Suspense } from "react";
import { connection } from "next/server";
import { Badge, Card, EmptyState, PageHeader, Skeleton } from "@/components/ui/misc";
import { Pagination } from "@/components/ui/pagination";
import { requireAdmin } from "@/server/auth/session";
import { adminListUsers } from "@/server/services/admin";
import { formatShortDate } from "@/lib/datetime";
import { controlClass } from "@/components/ui/styles";
import { buttonClass } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Users") };
}

export default function AdminUsersPage({ searchParams }: PageProps<"/[lang]/admin/users">) {
  return (
    <>
      <PageHeader title="Users" description="Find accounts, change roles, suspend or ban." />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/[lang]/admin/users">["searchParams"] }) {
  const { t, lang } = await getT();
  await connection();
  await requireAdmin("/admin/users");
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 100) : "";
  const role = typeof sp.role === "string" ? sp.role : "";
  const status = typeof sp.status === "string" ? sp.status : "";
  const page = Math.max(1, Math.min(500, Number(sp.page) || 1));
  const result = await adminListUsers({ q, role, status, page });
  return (
    <>
      <Form action="/admin/users" className="mb-5 flex flex-wrap gap-2">
        <input name="q" defaultValue={q} placeholder={t("Name, username or email")} className={cn(controlClass, "w-64 border-line")} />
        <select name="role" defaultValue={role} className={cn(controlClass, "w-40 border-line")}>
          <option value="">{t("All roles")}</option>
          <option value="user">{t("Users")}</option>
          <option value="organizer">{t("Organizers")}</option>
          <option value="admin">{t("Admins")}</option>
        </select>
        <select name="status" defaultValue={status} className={cn(controlClass, "w-40 border-line")}>
          <option value="">{t("Any status")}</option>
          <option value="active">{t("Active")}</option>
          <option value="suspended">{t("Suspended")}</option>
          <option value="banned">{t("Banned")}</option>
        </select>
        <button className={buttonClass("outline")}>{t("Filter")}</button>
      </Form>
      {result.items.length === 0 ? (
        <EmptyState title="No users found" />
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-2 font-medium">{t("User")}</th>
                <th className="px-3 py-2 font-medium">{t("Role")}</th>
                <th className="px-3 py-2 font-medium">{t("Status")}</th>
                <th className="px-3 py-2 font-medium">{t("Joined")}</th>
                <th className="px-5 py-2 font-medium">{t("Warnings")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {result.items.map((u) => (
                <tr key={u.id}>
                  <td className="px-5 py-3">
                    <Link href={`/admin/users/${u.id}`} className="font-medium text-ink hover:text-brand-700">
                      {u.name}
                    </Link>
                    <p className="text-xs text-slate-500">
                      @{u.username} &middot; {u.email}
                      {!u.emailVerified && " (unverified)"}
                    </p>
                  </td>
                  <td className="px-3 py-3 capitalize">{t(u.role)}</td>
                  <td className="px-3 py-3">
                    <Badge tone={u.status === "active" ? "green" : u.status === "banned" ? "red" : "amber"} className="capitalize">
                      {u.status}
                    </Badge>
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 text-slate-600">{formatShortDate(u.createdAt, lang)}</td>
                  <td className="px-5 py-3 tabular-nums">{u.warningsCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
      <Pagination page={result.page} totalPages={result.totalPages} basePath="/admin/users" params={{ q, role, status }} />
    </>
  );
}
