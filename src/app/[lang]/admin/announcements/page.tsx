import type { Metadata } from "next";
import { getT } from "@/i18n/server";
import { Suspense } from "react";
import { connection } from "next/server";
import { Card, PageHeader, Skeleton } from "@/components/ui/misc";
import { BroadcastForm } from "@/components/forms/admin-forms";
import { requireAdmin } from "@/server/auth/session";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Announcements") };
}

export default function AnnouncementsPage() {
  return (
    <>
      <PageHeader title="Announcements" description="Send an in-app notification to many people at once. Email goes only to people who opted in to updates." />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Content />
      </Suspense>
    </>
  );
}

async function Content() {
  await connection();
  await requireAdmin("/admin/announcements");
  return (
    <Card className="max-w-2xl p-5">
      <BroadcastForm />
    </Card>
  );
}
