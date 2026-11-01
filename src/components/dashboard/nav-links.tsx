"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { NavItem } from "./shell";
import { cn } from "@/lib/utils";

export function NavLinks({ nav, activeAware = true }: { nav: NavItem[]; activeAware?: boolean }) {
  // usePathname must only run when this component is rendered inside <Suspense>.
  return activeAware ? <ActiveLinks nav={nav} /> : <Links nav={nav} pathname={null} />;
}

function ActiveLinks({ nav }: { nav: NavItem[] }) {
  const pathname = usePathname();
  return <Links nav={nav} pathname={pathname} />;
}

function Links({ nav, pathname }: { nav: NavItem[]; pathname: string | null }) {
  return (
    <>
      {nav.map((item) => {
        const active = pathname ? (item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`)) : false;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "press flex shrink-0 items-center gap-2.5 rounded-full px-4 py-2.5 text-[0.9375rem] font-semibold transition-colors",
              active ? "bg-ink text-canvas" : "text-ink hover:bg-sunk",
            )}
          >
            <span className={cn("[&>svg]:size-4", active ? "text-current" : "text-muted")} aria-hidden>
              {item.icon}
            </span>
            {item.label}
          </Link>
        );
      })}
    </>
  );
}
