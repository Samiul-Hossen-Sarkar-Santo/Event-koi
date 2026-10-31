import type { Metadata } from "next";
import { getT } from "@/i18n/server";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Download } from "lucide-react";
import { Badge, Card, CardHeader, PageHeader, Skeleton } from "@/components/ui/misc";
import { buttonClass } from "@/components/ui/button";
import {
  AvatarForm,
  DeleteAccountForm,
  EmailPrefsForm,
  PasswordForm,
  ProfileForm,
  SignOutOthersForm,
  UpgradeForm,
} from "@/components/dashboard/settings-forms";
import { requireUser } from "@/server/auth/session";
import { getProfile, hasOrganizedEvents } from "@/server/services/account";
import { formatDate } from "@/lib/datetime";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Settings") };
}

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Settings" description="Your profile, privacy and security." />
      <Suspense fallback={<Skeleton className="h-[40rem] w-full" />}>
        <Content />
      </Suspense>
    </>
  );
}

async function Content() {
  const { t, lang } = await getT();
  await connection();
  const user = await requireUser("/dashboard/settings");
  const [profile, hasEvents] = await Promise.all([getProfile(user.id), hasOrganizedEvents(user.id)]);
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader
          title="Account"
          description={
            <>
              @{profile.username} &middot; {profile.email} {t("· joined")}{" "}{formatDate(profile.createdAt, lang)}
            </>
          }
          action={<Badge tone={profile.role === "admin" ? "violet" : profile.role === "organizer" ? "brand" : "slate"} className="capitalize">{profile.role}</Badge>}
        />
        <div className="space-y-6 p-5">
          <AvatarForm name={profile.name} url={profile.avatarUrl} />
          <ProfileForm profile={profile} />
        </div>
      </Card>

      {profile.role === "user" && (
        <Card>
          <div id="organizer" className="scroll-mt-24" />
          <CardHeader title="Become an organizer" description="Post events for your club or organization. It is free." />
          <div className="p-5">
            <UpgradeForm verified={profile.emailVerified} />
          </div>
        </Card>
      )}

      <Card>
        <CardHeader title="Email preferences" />
        <div className="p-5">
          <EmailPrefsForm prefs={profile.emailPrefs} />
        </div>
      </Card>

      <Card>
        <CardHeader title="Password and sessions" />
        <div className="space-y-6 p-5">
          <PasswordForm />
          <div className="border-t border-line pt-5">
            <p className="mb-2 text-sm text-slate-600">{t("Signed in on a shared or lost device? End every session except this one.")}</p>
            <SignOutOthersForm />
          </div>
        </div>
      </Card>

      <Card>
        <CardHeader title="Your data" description="You control your personal data. See our Privacy Policy for details." />
        <div className="space-y-5 p-5">
          <div>
            <p className="mb-2 text-sm text-slate-600">{t("Download a copy of everything we store about you (JSON file).")}</p>
            <a href="/api/account/export" className={buttonClass("outline", "sm")} download>
              <Download className="size-4" aria-hidden /> {t("Download my data")}</a>
          </div>
          <div className="border-t border-line pt-5">
            <DeleteAccountForm isAdmin={profile.role === "admin"} hasEvents={hasEvents} requestedAt={profile.deletionRequestedAt ? profile.deletionRequestedAt.toISOString() : null} />
          </div>
          <p className="text-xs text-slate-500">
            {t("Questions about your data? Read the")}{" "}<Link href="/privacy" className="underline">{t("Privacy Policy")}</Link> {t("or")}{" "}<Link href="/contact" className="underline">{t("contact us")}</Link>.
          </p>
        </div>
      </Card>
    </div>
  );
}
