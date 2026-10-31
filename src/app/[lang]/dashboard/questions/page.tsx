import type { Metadata } from "next";
import { getT } from "@/i18n/server";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { MessageCircleQuestion } from "lucide-react";
import { Badge, Card, EmptyState, PageHeader, Skeleton } from "@/components/ui/misc";
import { requireUser } from "@/server/auth/session";
import { listMyQuestions } from "@/server/services/engagement";
import { relativeTime } from "@/lib/datetime";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("My questions") };
}

export default function MyQuestionsPage() {
  return (
    <>
      <PageHeader title="My questions" description="Questions you asked organizers and their replies." />
      <Suspense fallback={<Skeleton className="h-60 w-full" />}>
        <Questions />
      </Suspense>
    </>
  );
}

async function Questions() {
  const { t, lang } = await getT();
  await connection();
  const user = await requireUser("/dashboard/questions");
  const items = await listMyQuestions(user.id);
  const now = new Date();
  if (!items.length) {
    return (
      <EmptyState icon={<MessageCircleQuestion className="size-8" />} title="No questions yet">
        Ask organizers anything from an event page. Their replies will show up here.
      </EmptyState>
    );
  }
  return (
    <ul className="space-y-3">
      {items.map((q) => (
        <li key={q.id}>
          <Card className="p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              {q.event ? (
                <Link href={`/events/${q.event.slug}`} className="text-sm font-semibold text-brand-700 hover:underline">
                  {q.event.title}
                </Link>
              ) : (
                <span className="text-sm text-slate-500">{t("Event removed")}</span>
              )}
              <Badge tone={q.answer ? "green" : "amber"}>{q.answer ? "Answered" : "Waiting for reply"}</Badge>
            </div>
            <p className="mt-2 font-medium text-ink">{q.question}</p>
            <p className="text-xs text-slate-400">{t("Asked")}{" "}{relativeTime(q.createdAt, now, lang)}</p>
            {q.answer && <p className="mt-3 whitespace-pre-line border-l-2 border-brand-300 pl-3 text-sm text-slate-700">{q.answer}</p>}
          </Card>
        </li>
      ))}
    </ul>
  );
}
