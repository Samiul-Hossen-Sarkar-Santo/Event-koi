import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Container, PageHeader, Skeleton } from "@/components/ui/misc";
import { CategoryIcon } from "@/components/events/category-icon";
import { listActiveCategories } from "@/server/services/categories";

export const metadata: Metadata = {
  title: "Categories",
  description: "Browse events by type: hackathons, programming contests, business competitions, quizzes, olympiads, science fairs and more.",
};

export default function CategoriesPage() {
  return (
    <Container className="py-10">
      <PageHeader title="Categories" description="Pick a type of event to see what is coming up." />
      <Suspense fallback={<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 9 }).map((_, i) => <Skeleton key={i} className="h-28" />)}</div>}>
        <Grid />
      </Suspense>
    </Container>
  );
}

async function Grid() {
  await connection();
  const cats = await listActiveCategories();
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {cats.map((c) => (
        <Link key={c.slug} href={`/events?category=${c.slug}`} className="flex items-start gap-4 rounded-xl border border-line bg-white p-5 transition hover:border-brand-300 hover:shadow-sm">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-xl" style={{ background: `${c.color}1a`, color: c.color }}>
            <CategoryIcon icon={c.icon} className="size-6" />
          </span>
          <span>
            <span className="block font-semibold text-ink">{c.name}</span>
            {c.description && <span className="block text-sm text-slate-600">{c.description}</span>}
            <span className="mt-1 block text-xs font-medium text-brand-700">{c.eventCount ? `${c.eventCount} upcoming` : "No upcoming events yet"}</span>
          </span>
        </Link>
      ))}
    </div>
  );
}
