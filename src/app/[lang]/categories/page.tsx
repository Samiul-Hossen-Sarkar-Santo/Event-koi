import type { Metadata } from "next";
import { getT } from "@/i18n/server";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Container, PageHeader, Skeleton } from "@/components/ui/misc";
import { ArrowRight } from "lucide-react";
import { posterTone } from "@/components/events/poster";
import { formatNumber } from "@/lib/datetime";
import { listActiveCategories } from "@/server/services/categories";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return {
  title: t("Categories"),
  description: t("Browse events by type: hackathons, programming contests, business competitions, quizzes, olympiads, science fairs and more."),
};
}

export default function CategoriesPage() {
  return (
    <Container className="py-12 sm:py-16">
      <PageHeader title="Categories" description="Pick your kind of event and see what is coming up." />
      <Suspense fallback={<div className="space-y-3">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-card" />)}</div>}>
        <List />
      </Suspense>
    </Container>
  );
}

/** Every category as a strip of its own poster colour, name set large. */
async function List() {
  const { t, lang } = await getT();
  await connection();
  const cats = await listActiveCategories();
  return (
    <ul className="space-y-3">
      {cats.map((c) => {
        const tone = posterTone(c.slug);
        return (
          <li key={c.slug}>
            <Link
              href={`/events?category=${c.slug}`}
              className="group relative flex items-center justify-between gap-4 overflow-hidden rounded-card px-6 py-6 transition-transform duration-300 hover:-translate-y-0.5 sm:px-8"
              style={{ background: tone.bg, color: tone.ink }}
            >
              <span className="relative z-[1] min-w-0">
                <span className="font-display block text-[2.6rem] sm:text-[3.75rem]">{t(c.name)}</span>
                <span className="mt-1 block text-lg">
                  {c.description ? `${t(c.description)} · ` : ""}
                  <strong>{c.eventCount ? t("{count} upcoming", { count: formatNumber(c.eventCount, lang) }) : t("Nothing yet")}</strong>
                </span>
              </span>
              <span className="relative z-[1] hidden shrink-0 sm:block">
                <span className="flex size-12 items-center justify-center rounded-full bg-white/25 transition-transform duration-300 group-hover:rotate-[-30deg]">
                  <ArrowRight className="size-5" aria-hidden />
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
