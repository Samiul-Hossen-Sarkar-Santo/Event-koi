import type { ReactNode } from "react";
import { Container } from "@/components/ui/misc";
import { getT } from "@/i18n/server";
import { formatDate } from "@/lib/datetime";

/** Layout for long-form pages (legal, help, about). */
export async function ContentPage({
  title,
  intro,
  updated,
  toc,
  bnSummary,
  children,
}: {
  title: string;
  intro?: ReactNode;
  updated?: string;
  toc?: { id: string; label: string }[];
  /** Plain-language Bangla summary shown above an English legal text on the Bangla site. */
  bnSummary?: ReactNode;
  children: ReactNode;
}) {
  const { t, lang } = await getT();
  const updatedText = updated && lang === "bn" ? formatDate(new Date(updated), "bn") || updated : updated;
  return (
    <Container className="py-12">
      <div className={toc ? "lg:grid lg:grid-cols-[220px_1fr] lg:gap-12" : ""}>
        {toc && (
          <aside className="hidden lg:block">
            <nav aria-label={t("On this page")} className="sticky top-24 text-sm">
              <p className="mb-2 font-semibold text-ink">{t("On this page")}</p>
              <ol className="space-y-1.5">
                {toc.map((item) => (
                  <li key={item.id}>
                    <a href={`#${item.id}`} className="text-slate-600 hover:text-brand-700">
                      {t(item.label)}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          </aside>
        )}
        <article className="max-w-3xl">
          <h1 className="font-display text-[2.75rem] text-ink sm:text-[4rem]">{t(title)}</h1>
          {updated && <p className="mt-2 text-sm text-slate-500">{t("Last updated: {date}", { date: updatedText ?? "" })}</p>}
          {lang === "bn" && bnSummary ? (
            <section className="mt-6 rounded-xl border border-brand-200 bg-brand-50/60 p-5 text-slate-800">
              <h2 className="text-lg font-bold text-ink">সংক্ষেপে বাংলায়</h2>
              <div className="prose-legal mt-2 text-[15px]">{bnSummary}</div>
              <p className="mt-3 text-sm text-slate-600">
                নিচের পূর্ণ নথিটি ইংরেজিতে। এই সংক্ষেপ শুধু সহজে বোঝার জন্য; কোনো অমিল হলে ইংরেজি সংস্করণটিই প্রযোজ্য হবে। কোনো অংশ বুঝতে সমস্যা হলে আমাদের সঙ্গে যোগাযোগ করুন।
              </p>
            </section>
          ) : null}
          {intro && <div className="mt-4 text-lg text-slate-600">{typeof intro === "string" ? (lang === "bn" && bnSummary ? intro : t(intro)) : intro}</div>}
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
