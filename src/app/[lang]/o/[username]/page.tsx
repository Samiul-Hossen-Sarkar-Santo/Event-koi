import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { Globe } from "lucide-react";
import { Avatar, Container, EmptyState, Skeleton } from "@/components/ui/misc";
import { EventGrid, EventGridSkeleton } from "@/components/events/event-card";
import { ReportForm } from "@/components/events/event-actions";
import { getOrganizerPublicProfile, listPublicEventsByOrganizer } from "@/server/services/events";
import { listActiveCategories } from "@/server/services/categories";
import { getCurrentUser } from "@/server/auth/session";
import { formatDate } from "@/lib/datetime";
import { getT } from "@/i18n/server";

export async function generateMetadata({ params }: PageProps<"/[lang]/o/[username]">): Promise<Metadata> {
  await connection();
  const [{ username }, { t }] = await Promise.all([params, getT()]);
  const p = await getOrganizerPublicProfile(username);
  if (!p) return { title: t("Organizer not found"), robots: { index: false } };
  const name = p.organization || p.name;
  return { title: name, description: p.bio || t("Events organized by {name} on Event Koi.", { name }), alternates: { canonical: `/o/${p.username}` } };
}

export default function OrganizerProfilePage({ params }: PageProps<"/[lang]/o/[username]">) {
  return (
    <Container className="py-10">
      <Suspense
        fallback={
          <>
            <Skeleton className="h-28 w-full rounded-xl" />
            <div className="mt-8">
              <EventGridSkeleton count={3} />
            </div>
          </>
        }
      >
        <Content params={params} />
      </Suspense>
    </Container>
  );
}

async function Content({ params }: { params: Promise<{ username: string }> }) {
  const { t, lang } = await getT();
  await connection();
  const { username } = await params;
  const profile = await getOrganizerPublicProfile(username);
  if (!profile) notFound();
  const [events, categories, viewer] = await Promise.all([listPublicEventsByOrganizer(profile.id), listActiveCategories(), getCurrentUser()]);
  const now = new Date();
  const upcoming = events.filter((e) => (e.endAt ?? e.startAt) >= now).reverse();
  const past = events.filter((e) => (e.endAt ?? e.startAt) < now);
  const map = new Map(categories.map((c) => [c.slug, c]));
  const name = profile.organization || profile.name;
  return (
    <>
      <div className="flex flex-wrap items-start gap-6 rounded-card bg-night p-6 text-white sm:p-10">
        <Avatar name={name} url={profile.avatarUrl} size={96} />
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-[2.75rem] sm:text-[4rem]">{name}</h1>
          <p className="mt-1 text-night-muted">
            @{profile.username} {t("· on Event Koi since")}{" "}{formatDate(profile.createdAt, lang)}
          </p>
          {profile.bio && <p className="mt-4 max-w-2xl whitespace-pre-line text-lg">{profile.bio}</p>}
          {profile.website && (
            <a href={profile.website} target="_blank" rel="noopener noreferrer nofollow" className="mt-3 inline-flex items-center gap-1.5 font-semibold text-gold hover:underline">
              <Globe className="size-4" aria-hidden /> {t("Website")}</a>
          )}
        </div>
        {viewer?.id !== profile.id && <ReportForm targetType="user" targetId={profile.id} signedIn={Boolean(viewer)} returnTo={`/o/${profile.username}`} label="Report" />}
      </div>
      <section className="mt-16">
        <h2 className="font-display mb-8 text-[2.75rem] text-ink sm:text-[3.5rem]">{t("Upcoming events")}</h2>
        {upcoming.length ? <EventGrid events={upcoming} categories={map} now={now} /> : <EmptyState title="No upcoming events right now" />}
      </section>
      {past.length > 0 && (
        <section className="mt-20">
          <h2 className="font-display mb-8 text-[2.75rem] text-ink sm:text-[3.5rem]">{t("Past events")}</h2>
          <EventGrid events={past.slice(0, 12)} categories={map} now={now} />
        </section>
      )}
    </>
  );
}
