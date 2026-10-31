import { connection } from "next/server";
import { getPublishedEventMeta } from "@/server/services/events";
import { publicSettings } from "@/server/env";
import { toIcsDate } from "@/lib/datetime";

function icsEscape(s: string) {
  return s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

/** Download an .ics file so people can add the event to Google/Apple/Outlook calendars. */
export async function GET(_req: Request, ctx: RouteContext<"/[lang]/events/[slug]/calendar">) {
  await connection();
  const { slug } = await ctx.params;
  const e = await getPublishedEventMeta(slug);
  if (!e) return new Response("Not found", { status: 404 });
  const { appUrl } = publicSettings();
  const url = `${appUrl}/events/${e.slug}`;
  const end = e.endAt ?? new Date(e.startAt.getTime() + 2 * 3600_000);
  const location = e.mode === "online" ? "Online" : [e.venue, e.city].filter(Boolean).join(", ");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Event Koi//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${e._id}@eventkoi`,
    `DTSTAMP:${toIcsDate(new Date())}`,
    `DTSTART:${toIcsDate(e.startAt)}`,
    `DTEND:${toIcsDate(end)}`,
    `SUMMARY:${icsEscape(e.title)}`,
    `DESCRIPTION:${icsEscape(`${e.summary}\n\n${url}`)}`,
    `LOCATION:${icsEscape(location)}`,
    `URL:${url}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return new Response(lines.join("\r\n"), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${e.slug.slice(0, 60)}.ics"`,
      "Cache-Control": "public, max-age=300",
    },
  });
}
