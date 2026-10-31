import Link from "next/link";
import { Suspense } from "react";
import { Bell, ChevronDown, LayoutDashboard, LogOut, Menu, Settings, Shield, Sparkles, CalendarPlus } from "lucide-react";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme-toggle";
import { LanguageSwitcher } from "./language-switcher";
import { AuthSync } from "./auth-sync";
import { Container, Avatar, Skeleton } from "@/components/ui/misc";
import { ButtonLink } from "@/components/ui/button";
import { Dropdown } from "@/components/ui/dropdown";
import { getCurrentUser } from "@/server/auth/session";
import { unreadCount } from "@/server/services/account";
import { logoutAction } from "@/actions/auth";
import { getT } from "@/i18n/server";
import { formatNumber } from "@/lib/datetime";
import { msg } from "@/i18n/translate";

const NAV = [
  { href: "/events", label: msg("Browse events") },
  { href: "/events?when=this_week", label: msg("This week") },
  { href: "/organizers", label: msg("For organizers") },
  { href: "/help", label: msg("Help") },
];

export async function SiteHeader() {
  const { t } = await getT();
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface/90 backdrop-blur supports-[backdrop-filter]:bg-surface/75">
      <Container className="flex h-16 items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-6">
          <Logo />
          <nav aria-label={t("Main")} className="hidden items-center gap-1 lg:flex">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className="rounded-md px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 hover:text-ink">
                {t(n.label)}
              </Link>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-1">
          <div className="hidden items-center sm:flex">
            <LanguageSwitcher />
            <ThemeToggle />
          </div>
          <Suspense fallback={<Skeleton className="h-9 w-24 sm:w-40" />}>
            <UserNav />
          </Suspense>
          <Dropdown
            className="lg:hidden"
            summaryLabel={t("Open menu")}
            summaryClassName="flex size-10 items-center justify-center rounded-lg hover:bg-slate-100"
            panelClassName="w-60"
            summary={<Menu className="size-5" aria-hidden />}
          >
            <nav aria-label={t("Mobile")}>
              {NAV.map((n) => (
                <Link key={n.href} href={n.href} className="block rounded-md px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100">
                  {t(n.label)}
                </Link>
              ))}
            </nav>
            <div className="mt-1 flex items-center justify-between border-t border-line pt-1 sm:hidden">
              <LanguageSwitcher />
              <ThemeToggle />
            </div>
          </Dropdown>
        </div>
      </Container>
    </header>
  );
}

async function UserNav() {
  const [user, { t, lang }] = await Promise.all([getCurrentUser(), getT()]);
  if (!user) {
    return (
      <div className="flex items-center gap-1">
        <AuthSync userId={null} />
        <span className="hidden sm:block">
          <ButtonLink href="/login" variant="ghost" size="sm">
            {t("Sign in")}
          </ButtonLink>
        </span>
        <ButtonLink href="/signup" size="sm">
          {t("Get started")}
        </ButtonLink>
      </div>
    );
  }
  const unread = await unreadCount(user.id);
  const isOrganizer = user.role === "organizer" || user.role === "admin";
  return (
    <div className="flex items-center gap-1">
      <AuthSync userId={user.id} />
      {isOrganizer && (
        <span className="hidden md:block">
          <ButtonLink href="/organizer/events/new" size="sm">
            <CalendarPlus className="size-4" aria-hidden /> {t("Post event")}
          </ButtonLink>
        </span>
      )}
      <Link
        href="/dashboard/notifications"
        className="relative flex size-10 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100"
        aria-label={unread ? t("Notifications, {count} unread", { count: unread }) : t("Notifications")}
      >
        <Bell className="size-5" aria-hidden />
        {unread > 0 && (
          <span className="absolute right-1.5 top-1.5 flex min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-white">
            {unread > 9 ? `${formatNumber(9, lang)}+` : formatNumber(unread, lang)}
          </span>
        )}
      </Link>
      <Dropdown
        summaryLabel={t("Account menu")}
        summaryClassName="flex items-center gap-1.5 rounded-lg p-1 hover:bg-slate-100"
        panelClassName="w-60"
        summary={
          <>
            <Avatar name={user.name} url={user.avatarUrl} size={32} />
            <ChevronDown className="hidden size-4 text-slate-500 sm:block" aria-hidden />
          </>
        }
      >
        <div className="border-b border-line px-3 pb-2 pt-1">
          <p className="truncate text-sm font-semibold text-ink">{user.name}</p>
          <p className="truncate text-xs text-slate-500">@{user.username}</p>
        </div>
        <div className="py-1">
          <MenuLink href="/dashboard" icon={<LayoutDashboard className="size-4" />}>
            {t("My dashboard")}
          </MenuLink>
          {isOrganizer && (
            <MenuLink href="/organizer" icon={<Sparkles className="size-4" />}>
              {t("Organizer studio")}
            </MenuLink>
          )}
          {user.role === "admin" && (
            <MenuLink href="/admin" icon={<Shield className="size-4" />}>
              {t("Admin panel")}
            </MenuLink>
          )}
          <MenuLink href="/dashboard/settings" icon={<Settings className="size-4" />}>
            {t("Settings")}
          </MenuLink>
        </div>
        <form action={logoutAction} className="border-t border-line pt-1">
          <button type="submit" className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-100">
            <LogOut className="size-4" aria-hidden /> {t("Sign out")}
          </button>
        </form>
      </Dropdown>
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
