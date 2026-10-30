import type { Metadata } from "next";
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

export const metadata: Metadata = { title: "Questions" };

const TABS = [
  { key: "pending", label: "Unanswered" },
  { key: "answered", label: "Answered" },
  { key: "archived", label: "Archived" },
] as const;

export default function QuestionsPage({ searchParams }: PageProps<"/organizer/questions">) {
  return (
    <>
      <PageHeader title="Questions" description="Answer once, and publish useful answers on the event page so others do not have to ask." />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/organizer/questions">["searchParams"] }) {
  await connection();
  const user = await requireOrganizer("/organizer/questions");
  const sp = await searchParams;
  const tab = TABS.find((t) => t.key === sp.tab)?.key ?? "pending";
  const items = await listOrganizerQuestions(user, tab);
  const now = new Date();
  return (
    <>
      <nav className="mb-5 flex gap-1 border-b border-line" aria-label="Question status">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={t.key === "pending" ? "/organizer/questions" : `/organizer/questions?tab=${t.key}`}
            aria-current={tab === t.key ? "page" : undefined}
            className={cn("-mb-px border-b-2 px-4 py-2 text-sm font-medium", tab === t.key ? "border-brand-700 text-brand-800" : "border-transparent text-slate-600 hover:text-ink")}
          >
            {t.label}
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
                    <span className="text-xs text-slate-500">{relativeTime(q.createdAt, now)}</span>
                  </div>
                </div>
                <p className="mt-2 whitespace-pre-line font-medium text-ink">{q.question}</p>
                <p className="text-xs text-slate-500">From {q.askerName}</p>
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
