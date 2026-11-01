import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { Card, CardHeader, PageHeader, Skeleton } from "@/components/ui/misc";
import { AddTeamMemberForm, TeamList, TransferOwnershipForm } from "@/components/forms/team-forms";
import { requireOrganizer } from "@/server/auth/session";
import { listTeam } from "@/server/services/event-team";
import { AppError } from "@/server/errors";
import { can, EVENT_ROLE_LABELS } from "@/lib/event-team";
import { getT } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Event team") };
}

export default function TeamPage({ params }: PageProps<"/[lang]/organizer/events/[id]/team">) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const [{ id }, user, { t }] = await Promise.all([params, requireOrganizer(), getT()]);
  let team;
  try {
    team = await listTeam(user, id);
  } catch (err) {
    if (err instanceof AppError) notFound();
    throw err;
  }
  const { myRole, members, event } = team;
  const candidates = members.filter((m) => m.role !== "owner" && m.canPost);
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={
          <Link href={`/events/${event.slug}`} className="hover:underline">
            {event.title}
          </Link>
        }
        title={t("Event team")}
        description={t("Run this event together. Your role here: {role}.", { role: t(EVENT_ROLE_LABELS[myRole]) })}
      />
      <Card>
        <CardHeader title="Who runs this event" description="The owner is shown on the event page. Everyone here sees it in their organizer studio." />
        <TeamList eventId={id} members={members} myRole={myRole} myId={user.id} />
      </Card>
      {can(myRole, "team") && (
        <Card>
          <CardHeader title="Add someone" description="They need an organizer account with a confirmed email. Up to 10 people per event." />
          <div className="p-5 sm:p-6">
            <AddTeamMemberForm eventId={id} myRole={myRole} />
          </div>
        </Card>
      )}
      {can(myRole, "transfer") && (
        <Card>
          <CardHeader title="Hand over this event" description="Moving on from the club? Give the event to someone on the team." />
          <div className="p-5 sm:p-6">
            {candidates.length ? (
              <TransferOwnershipForm eventId={id} candidates={candidates} />
            ) : (
              <p className="text-muted">{t("Add the new owner to the team first, then come back here.")}</p>
            )}
          </div>
        </Card>
      )}
      <Card className="p-5 sm:p-6">
        <h2 className="text-lg font-bold text-ink">{t("Who can do what")}</h2>
        <ul className="mt-3 space-y-2 text-ink">
          <li>
            <strong>{t("Owner")}:</strong> {t("everything, including handing the event over and asking an admin to unpublish or delete it.")}
          </li>
          <li>
            <strong>{t("Event admin")}:</strong> {t("edits the event, answers questions, handles sponsor inquiries, sees stats and adds moderators.")}
          </li>
          <li>
            <strong>{t("Event moderator")}:</strong> {t("answers questions and sees stats.")}
          </li>
        </ul>
      </Card>
    </div>
  );
}
