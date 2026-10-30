import type { ReactNode } from "react";
import { Container } from "@/components/ui/misc";

/** Layout for long-form pages (legal, help, about). */
export function ContentPage({
  title,
  intro,
  updated,
  toc,
  children,
}: {
  title: string;
  intro?: ReactNode;
  updated?: string;
  toc?: { id: string; label: string }[];
  children: ReactNode;
}) {
  return (
    <Container className="py-12">
      <div className={toc ? "lg:grid lg:grid-cols-[220px_1fr] lg:gap-12" : ""}>
        {toc && (
          <aside className="hidden lg:block">
            <nav aria-label="On this page" className="sticky top-24 text-sm">
              <p className="mb-2 font-semibold text-ink">On this page</p>
              <ol className="space-y-1.5">
                {toc.map((t) => (
                  <li key={t.id}>
                    <a href={`#${t.id}`} className="text-slate-600 hover:text-brand-700">
                      {t.label}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          </aside>
        )}
        <article className="max-w-3xl">
          <h1 className="text-3xl font-extrabold text-ink sm:text-4xl">{title}</h1>
          {updated && <p className="mt-2 text-sm text-slate-500">Last updated: {updated}</p>}
          {intro && <div className="mt-4 text-lg text-slate-600">{intro}</div>}
          <div className="prose-legal mt-8">{children}</div>
        </article>
      </div>
    </Container>
  );
}

/** Section heading with an anchor id. */
export function H2({ id, children }: { id: string; children: ReactNode }) {
  return <h2 id={id}>{children}</h2>;
}
