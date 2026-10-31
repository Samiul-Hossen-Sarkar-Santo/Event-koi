import type { Metadata } from "next";
import { getT } from "@/i18n/server";
import { msg } from "@/i18n/translate";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { MessageCircleQuestion } from "lucide-react";
import { Badge, Card, EmptyState, PageHeader, Skeleton } from "@/components/ui/misc";
import { AnswerForm, QuestionToggles } from "@/components/forms/organizer-forms";
import { requireOrganizer } from "@/server/auth/session";
import { listOrganizerQuestions } from "@/server/services/engagement";
import { relativeTime } from "@/lib/datetime";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Questions") };
}

const TABS = [
  { key: "pending", label: msg("Unanswered") },
  { key: "answered", label: msg("Answered") },
  { key: "archived", label: msg("Archived") },
] as const;

export default function QuestionsPage({ searchParams }: PageProps<"/[lang]/organizer/questions">) {
  return (
    <>
      <PageHeader title="Questions" description="Answer once, and publish useful answers on the event page so others do not have to ask." />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/[lang]/organizer/questions">["searchParams"] }) {
  const { t, lang } = await getT();
  await connection();
  const user = await requireOrganizer("/organizer/questions");
  const sp = await searchParams;
  const tab = TABS.find((x) => x.key === sp.tab)?.key ?? "pending";
  const items = await listOrganizerQuestions(user, tab);
  const now = new Date();
  return (
    <>
      <nav className="mb-5 flex gap-1 border-b border-line" aria-label={t("Question status")}>
        {TABS.map((x) => (
          <Link
            key={x.key}
            href={x.key === "pending" ? "/organizer/questions" : `/organizer/questions?tab=${x.key}`}
            aria-current={tab === x.key ? "page" : undefined}
            className={cn("-mb-px border-b-2 px-4 py-2 text-sm font-medium", tab === x.key ? "border-brand-700 text-brand-800" : "border-transparent text-slate-600 hover:text-ink")}
          >
            {t(x.label)}
          </Link>
        ))}
      </nav>
      {items.length === 0 ? (
        <EmptyState icon={<MessageCircleQuestion className="size-8" />} title={tab === "pending" ? "No unanswered questions" : "Nothing here"}>
          {tab === "pending" ? "When people ask about your events, their questions land here and you get an email." : undefined}
        </EmptyState>
      ) : (
        <ul className="space-y-4">
          {items.map((q) => (
            <li key={q.id}>
              <Card className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <Link href={q.event.slug ? `/events/${q.event.slug}` : "#"} className="font-semibold text-brand-700 hover:underline">
                    {q.event.title}
                  </Link>
                  <div className="flex items-center gap-2">
                    {q.isPublic && <Badge tone="green">Public</Badge>}
                    <span className="text-xs text-slate-500">{relativeTime(q.createdAt, now, lang)}</span>
                  </div>
                </div>
                <p className="mt-2 whitespace-pre-line font-medium text-ink">{q.question}</p>
                <p className="text-xs text-slate-500">{t("From")}{" "}{q.askerName}</p>
                <div className="mt-4 border-t border-line pt-4">
                  {tab !== "archived" && <AnswerForm id={q.id} answer={q.answer} isPublic={q.isPublic} />}
                  {tab === "archived" && q.answer && <p className="whitespace-pre-line border-l-2 border-brand-300 pl-3 text-sm text-slate-700">{q.answer}</p>}
                  <div className="mt-3">
                    <QuestionToggles id={q.id} isPublic={q.isPublic} archived={q.status === "archived"} answered={Boolean(q.answer)} />
                  </div>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
