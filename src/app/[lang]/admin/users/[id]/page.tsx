import type { Metadata } from "next";
import { getT } from "@/i18n/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { Alert, Badge, Card, CardHeader, PageHeader, Skeleton } from "@/components/ui/misc";
import { UserRestrictionsForm, UserRoleForm, UserStatusForm, WarnUserForm } from "@/components/forms/admin-forms";
import { requireAdmin } from "@/server/auth/session";
import { adminGetUser } from "@/server/services/admin";
import { AppError } from "@/server/errors";
import { formatDateTime } from "@/lib/datetime";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("User") };
}

export default function AdminUserPage({ params }: PageProps<"/[lang]/admin/users/[id]">) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: { params: Promise<{ id: string }> }) {
  const { t, lang } = await getT();
  await connection();
  const [admin, { id }] = await Promise.all([requireAdmin(), params]);
  let data;
  try {
    data = await adminGetUser(id);
  } catch (err) {
    if (err instanceof AppError) notFound();
    throw err;
  }
  const { user, warnings, eventCount, reportsAgainst } = data;
  const self = admin.id === user.id;
  return (
    <>
      <PageHeader
        eyebrow={<Link href="/admin/users" className="hover:underline">{t("Users")}</Link>}
        title={user.name}
        description={
          <>
            @{user.username} &middot; {user.email} {user.emailVerified ? "" : "(email not confirmed)"}
          </>
        }
        actions={
          <div className="flex gap-2">
            <Badge className="capitalize">{user.role}</Badge>
            <Badge tone={user.status === "active" ? "green" : user.status === "banned" ? "red" : "amber"} className="capitalize">
              {user.status}
            </Badge>
          </div>
        }
      />
      {self && <Alert kind="info" className="mb-6">This is your own account. Use Settings to change it; admins cannot moderate themselves.</Alert>}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5 text-sm text-slate-700 lg:col-span-2">
          <dl className="grid gap-4 sm:grid-cols-4">
            <div>
              <dt className="text-xs text-slate-500">{t("Joined")}</dt>
              <dd>{formatDateTime(user.createdAt, lang)}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">{t("Last sign-in")}</dt>
              <dd>{user.lastLoginAt ? formatDateTime(user.lastLoginAt, lang) : t("Never")}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">{t("Events posted")}</dt>
              <dd>{eventCount}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">{t("Reports against")}</dt>
              <dd>{reportsAgainst}</dd>
            </div>
          </dl>
          {user.status !== "active" && (
            <p className="mt-4 rounded-lg bg-amber-50 p-3 text-amber-900">
              {user.status === "suspended" && user.statusUntil ? `Suspended until ${formatDateTime(user.statusUntil, lang)}. ` : ""}
              {user.statusReason ? `Reason: ${user.statusReason}` : ""}
            </p>
          )}
        </Card>
        {!self && (
          <>
            <Card>
              <CardHeader title="Account status" description="Suspending or banning signs the user out immediately and emails them." />
              <div className="p-5">
                <UserStatusForm id={user.id} status={user.status} />
              </div>
            </Card>
            <Card>
              <CardHeader title="Role and restrictions" />
              <div className="space-y-6 p-5">
                <UserRoleForm id={user.id} role={user.role} />
                <UserRestrictionsForm id={user.id} r={user.restrictions} />
              </div>
            </Card>
            <Card className="lg:col-span-2">
              <CardHeader title={`Warnings (${user.warningsCount})`} />
              <div className="grid gap-6 p-5 md:grid-cols-2">
                <WarnUserForm id={user.id} />
                <ul className="space-y-3 text-sm">
                  {warnings.length === 0 && <li className="text-slate-500">{t("No warnings.")}</li>}
                  {warnings.map((w) => (
                    <li key={w.id} className="rounded-lg border border-line p-3">
                      <p className="text-slate-800">{w.reason}</p>
                      <p className="mt-1 text-xs text-slate-500">
                        {formatDateTime(w.createdAt, lang)} {t("by")}{" "}{w.by}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            </Card>
          </>
        )}
      </div>
    </>
  );
}
