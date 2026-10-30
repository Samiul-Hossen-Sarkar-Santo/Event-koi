import Link from "next/link";
import { Suspense } from "react";
import { Bell, ChevronDown, LayoutDashboard, LogOut, Menu, Settings, Shield, Sparkles, CalendarPlus } from "lucide-react";
import { Logo } from "./logo";
import { Container, Avatar, Skeleton } from "@/components/ui/misc";
import { ButtonLink } from "@/components/ui/button";
import { getCurrentUser } from "@/server/auth/session";
import { unreadCount } from "@/server/services/account";
import { logoutAction } from "@/actions/auth";

const NAV = [
  { href: "/events", label: "Browse events" },
  { href: "/events?when=this_week", label: "This week" },
  { href: "/organizers", label: "For organizers" },
  { href: "/help", label: "Help" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/90 backdrop-blur supports-[backdrop-filter]:bg-white/75">
      <Container className="flex h-16 items-center justify-between gap-4">
        <div className="flex items-center gap-8">
          <Logo />
          <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className="rounded-md px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 hover:text-ink">
                {n.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-2">
          <Suspense fallback={<Skeleton className="h-9 w-24 sm:w-40" />}>
            <UserNav />
          </Suspense>
          <details className="relative md:hidden">
            <summary className="flex size-10 cursor-pointer list-none items-center justify-center rounded-lg hover:bg-slate-100 [&::-webkit-details-marker]:hidden" aria-label="Open menu">
              <Menu className="size-5" aria-hidden />
            </summary>
            <nav aria-label="Mobile" className="absolute right-0 mt-2 w-56 rounded-xl border border-line bg-white p-2 shadow-lg">
              {NAV.map((n) => (
                <Link key={n.href} href={n.href} className="block rounded-md px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100">
                  {n.label}
                </Link>
              ))}
              <Link href="/login" className="block rounded-md px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100">
                Sign in
              </Link>
            </nav>
          </details>
        </div>
      </Container>
    </header>
  );
}

async function UserNav() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <div className="flex items-center gap-2">
        <span className="hidden sm:block">
          <ButtonLink href="/login" variant="ghost" size="sm">
            Sign in
          </ButtonLink>
        </span>
        <ButtonLink href="/signup" size="sm">
          Get started
        </ButtonLink>
      </div>
    );
  }
  const unread = await unreadCount(user.id);
  const isOrganizer = user.role === "organizer" || user.role === "admin";
  return (
    <div className="flex items-center gap-1">
      {isOrganizer && (
        <span className="hidden sm:block">
          <ButtonLink href="/organizer/events/new" size="sm">
            <CalendarPlus className="size-4" aria-hidden /> Post event
          </ButtonLink>
        </span>
      )}
      <Link href="/dashboard/notifications" className="relative flex size-10 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100" aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}>
        <Bell className="size-5" aria-hidden />
        {unread > 0 && (
          <span className="absolute right-1.5 top-1.5 flex min-w-4 items-center justify-center rounded-full bg-brand-700 px-1 text-[10px] font-bold text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </Link>
      <details className="relative">
        <summary className="flex cursor-pointer list-none items-center gap-1.5 rounded-lg p-1 hover:bg-slate-100 [&::-webkit-details-marker]:hidden" aria-label="Account menu">
          <Avatar name={user.name} url={user.avatarUrl} size={32} />
          <ChevronDown className="hidden size-4 text-slate-500 sm:block" aria-hidden />
        </summary>
        <div className="absolute right-0 mt-2 w-60 rounded-xl border border-line bg-white p-2 shadow-lg">
          <div className="border-b border-line px-3 pb-2 pt-1">
            <p className="truncate text-sm font-semibold text-ink">{user.name}</p>
            <p className="truncate text-xs text-slate-500">@{user.username}</p>
          </div>
          <div className="py-1">
            <MenuLink href="/dashboard" icon={<LayoutDashboard className="size-4" />}>
              My dashboard
            </MenuLink>
            {isOrganizer && (
              <MenuLink href="/organizer" icon={<Sparkles className="size-4" />}>
                Organizer studio
              </MenuLink>
            )}
            {user.role === "admin" && (
              <MenuLink href="/admin" icon={<Shield className="size-4" />}>
                Admin panel
              </MenuLink>
            )}
            <MenuLink href="/dashboard/settings" icon={<Settings className="size-4" />}>
              Settings
            </MenuLink>
          </div>
          <form action={logoutAction} className="border-t border-line pt-1">
            <button type="submit" className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-100">
              <LogOut className="size-4" aria-hidden /> Sign out
            </button>
          </form>
        </div>
      </details>
    </div>
  );
}

function MenuLink({ href, icon, children }: { href: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <Link href={href} className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-slate-700 hover:bg-slate-100">
      <span className="text-slate-500" aria-hidden>
        {icon}
      </span>
      {children}
    </Link>
  );
}
