import type { Metadata } from "next";
import Link from "next/link";
import Form from "next/form";
import { Suspense } from "react";
import { connection } from "next/server";
import { Badge, Card, EmptyState, PageHeader, Pagination, Skeleton } from "@/components/ui/misc";
import { EventModerationForms } from "@/components/forms/admin-forms";
import { requireAdmin } from "@/server/auth/session";
import { adminListEvents } from "@/server/services/admin";
import { formatShortDate } from "@/lib/datetime";
import { controlClass } from "@/components/ui/styles";
import { buttonClass } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Events" };

export default function AdminEventsPage({ searchParams }: PageProps<"/admin/events">) {
  return (
    <>
      <PageHeader title="Events" description="Search, suspend or remove listings." />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/admin/events">["searchParams"] }) {
  await connection();
  await requireAdmin("/admin/events");
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 100) : "";
  const status = typeof sp.status === "string" ? sp.status : "";
  const page = Math.max(1, Math.min(500, Number(sp.page) || 1));
  const result = await adminListEvents({ q, status, page });
  return (
    <>
      <Form action="/admin/events" className="mb-5 flex flex-wrap gap-2">
        <input name="q" defaultValue={q} placeholder="Search by title" className={cn(controlClass, "w-64 border-line")} />
        <select name="status" defaultValue={status} className={cn(controlClass, "w-44 border-line")}>
          <option value="">All statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
          <option value="suspended">Suspended</option>
        </select>
        <button className={buttonClass("outline")}>Filter</button>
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
                  <p className="text-sm text-slate-600">
                    {formatShortDate(e.startAt)} &middot; by{" "}
                    {e.organizer.id ? (
                      <Link href={`/admin/users/${e.organizer.id}`} className="hover:underline">
                        @{e.organizer.username}
                      </Link>
                    ) : (
                      "deleted user"
                    )}{" "}
                    &middot; added {formatShortDate(e.createdAt)}
                  </p>
                </div>
                <EventModerationForms id={e.id} status={e.status} />
              </li>
            ))}
          </ul>
        </Card>
      )}
      <Pagination page={result.page} totalPages={result.totalPages} basePath="/admin/events" params={{ q, status }} />
    </>
  );
}
