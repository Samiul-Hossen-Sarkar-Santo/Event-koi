import { Suspense, type ReactNode } from "react";
import { NavLinks } from "./nav-links";
import { getT } from "@/i18n/server";

export type NavItem = { href: string; label: string; icon: ReactNode; exact?: boolean };

/** Sidebar layout for dashboards. Becomes a horizontal scroller on small screens. */
export async function DashboardShell({ title: rawTitle, nav: rawNav, children }: { title: string; nav: NavItem[]; children: ReactNode }) {
  const { t } = await getT();
  const title = t(rawTitle);
  const nav = rawNav.map((n) => ({ ...n, label: t(n.label) }));
  return (
    <div className="mx-auto w-full max-w-[1320px] px-4 py-10 sm:px-8 lg:grid lg:grid-cols-[240px_1fr] lg:gap-12">
      <aside className="mb-6 lg:mb-0">
        <p className="mb-3 hidden px-4 text-sm font-bold text-muted lg:block">{title}</p>
        <nav aria-label={title} className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 lg:sticky lg:top-24 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0">
          <Suspense fallback={<NavLinks nav={nav} activeAware={false} />}>
            <NavLinks nav={nav} />
          </Suspense>
        </nav>
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
