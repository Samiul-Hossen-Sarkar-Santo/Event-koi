import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { History } from "lucide-react";
import { getT } from "@/i18n/server";
import { msg, type TFunction } from "@/i18n/translate";
import { Card, EmptyState, PageHeader, Skeleton } from "@/components/ui/misc";
import { requireAdmin } from "@/server/auth/session";
import { adminListEventRevisions } from "@/server/services/admin";
import { AppError } from "@/server/errors";
import { formatDateTime, type DateLang } from "@/lib/datetime";
import { EVENT_MODE_LABELS, EVENT_STATUS_LABELS, type EventMode, type EventStatus } from "@/lib/constants";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Edit history") };
}

const FIELD_LABELS: Record<string, string> = {
  title: msg("Event title"),
  summary: msg("Short summary"),
  description: msg("Full description"),
  category: msg("Category"),
  startAt: msg("Starts"),
  endAt: msg("Ends"),
  registrationDeadline: msg("Registration deadline"),
  mode: msg("Format"),
  venue: msg("Venue"),
  city: msg("City"),
  eligibility: msg("Eligibility"),
  teamSize: msg("Team size"),
  fee: msg("Fee"),
  prizes: msg("Prizes"),
  rules: msg("Rules"),
  schedule: msg("Schedule"),
  registrationUrl: msg("Registration link"),
  contact: msg("Public contact details"),
  speakers: msg("Speakers and judges"),
  sponsors: msg("Sponsors and partners"),
  faqs: msg("FAQs"),
  coverImage: msg("Cover image"),
  status: msg("Status"),
};

/** Turn a stored value into something readable for moderators. */
function show(field: string, value: string, t: TFunction, lang: DateLang): string {
  if (!value) return "";
  if (["startAt", "endAt", "registrationDeadline"].includes(field)) return formatDateTime(value, lang) || value;
  if (field === "mode") return t(EVENT_MODE_LABELS[value as EventMode] ?? value);
  if (field === "status") return t(EVENT_STATUS_LABELS[value as EventStatus] ?? value);
  if (value.startsWith("{") || value.startsWith("[")) {
    try {
      const data: unknown = JSON.parse(value);
      const rows = (Array.isArray(data) ? data : [data]) as Record<string, string>[];
      return rows
        .map((r) =>
          Object.entries(r)
            .filter(([, v]) => v)
            .map(([k, v]) => `${k}: ${v}`)
            .join(" · "),
        )
        .join("\n");
    } catch {
      return value;
    }
  }
  return value;
}

export default function EventHistoryPage({ params }: PageProps<"/[lang]/admin/events/[id]/history">) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  await requireAdmin("/admin/events");
  const [{ id }, { t, lang }] = await Promise.all([params, getT()]);
  let data;
  try {
    data = await adminListEventRevisions(id);
  } catch (err) {
    if (err instanceof AppError) notFound();
    throw err;
  }
  return (
    <>
      <PageHeader
        eyebrow="Edit history"
        title={data.title}
        description={
          <>
            {t("Every saved change, newest first. Kept for 12 months, even if the event is deleted.")}{" "}
            {data.slug ? (
              <Link href={`/events/${data.slug}`} className="text-brand-700 hover:underline">
                {t("View event page")}
              </Link>
            ) : (
              <span className="font-medium text-red-700">{t("This event has been deleted.")}</span>
            )}
          </>
        }
      />
      {data.revisions.length === 0 ? (
        <EmptyState icon={<History className="size-8" />} title="No edits yet">
          The event has not been changed since it was created.
        </EmptyState>
      ) : (
        <ol className="space-y-4">
          {data.revisions.map((r) => (
            <li key={r.id}>
              <Card className="p-5">
                <p className="text-sm text-slate-600">
                  <span className="font-semibold text-ink">{formatDateTime(r.at, lang)}</span>
                  {r.editor && (
                    <>
                      {" · "}
                      <Link href={`/admin/users/${r.editor.id}`} className="hover:underline">
                        {r.editor.name} (@{r.editor.username})
                      </Link>
                    </>
                  )}
                </p>
                <div className="mt-3 space-y-3">
                  {r.changes.map((c, i) => (
                    <div key={i}>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{t(FIELD_LABELS[c.field] ?? c.field)}</p>
                      <div className="mt-1 grid gap-2 sm:grid-cols-2">
                        <div className="rounded-md border border-red-200 bg-red-50 p-2 text-sm text-red-900">
                          <span className="sr-only">{t("Before")}: </span>
                          <p className="max-h-48 overflow-auto whitespace-pre-wrap break-words">{show(c.field, c.before, t, lang) || <em className="text-red-700/70">{t("(empty)")}</em>}</p>
                        </div>
                        <div className="rounded-md border border-emerald-200 bg-emerald-50 p-2 text-sm text-emerald-900">
                          <span className="sr-only">{t("After")}: </span>
                          <p className="max-h-48 overflow-auto whitespace-pre-wrap break-words">{show(c.field, c.after, t, lang) || <em className="text-emerald-700/70">{t("(empty)")}</em>}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
