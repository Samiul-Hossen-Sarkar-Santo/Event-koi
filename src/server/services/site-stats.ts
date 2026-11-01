import "server-only";
import { connectDB } from "../db";
import { Event } from "../models/event";
import { User } from "../models/user";
import { Favorite, Question, SiteDailyStat, SiteVisitor, SponsorInquiry } from "../models/misc";
import { dhakaDay } from "@/lib/datetime";
import { TRAFFIC_SOURCES } from "@/lib/constants";

/**
 * Count one visit to the site (one browser session). The visitor key is the same hashed
 * key used for event views; it is only used to count unique visitors per day.
 */
export async function recordSiteVisit(visitor: string, now: Date = new Date()) {
  await connectDB();
  const day = dhakaDay(now);
  let isNew = false;
  try {
    await SiteVisitor.create({ day, visitor });
    isNew = true;
  } catch (err) {
    if ((err as { code?: number }).code !== 11000) throw err;
  }
  await SiteDailyStat.updateOne({ day }, { $inc: { visits: 1, visitors: isNew ? 1 : 0 } }, { upsert: true });
}

/** Admin-only numbers: traffic, engagement and growth. */
export async function siteKpis(now: Date = new Date(), days = 30) {
  await connectDB();
  const keys = Array.from({ length: days }, (_, i) => dhakaDay(new Date(now.getTime() - (days - 1 - i) * 86400_000)));
  const weekAgo = new Date(now.getTime() - 7 * 86400_000);
  const [allTime, recent, eventTotals, saves, questions, answered, inquiries, signups7d, sources, top] = await Promise.all([
    SiteDailyStat.aggregate<{ visits: number; firstDay: string }>([{ $group: { _id: null, visits: { $sum: "$visits" }, firstDay: { $min: "$day" } } }]),
    SiteDailyStat.find({ day: { $gte: keys[0] } }).lean(),
    Event.aggregate<{ views: number; clicks: number; published: number }>([
      {
        $group: {
          _id: null,
          views: { $sum: "$stats.views" },
          clicks: { $sum: "$stats.registrationClicks" },
          published: { $sum: { $cond: [{ $eq: ["$status", "published"] }, 1, 0] } },
        },
      },
    ]),
    Favorite.countDocuments(),
    Question.countDocuments(),
    Question.countDocuments({ status: "answered" }),
    SponsorInquiry.countDocuments(),
    User.countDocuments({ createdAt: { $gte: weekAgo } }),
    Event.aggregate<Record<string, number>>([
      { $group: { _id: null, ...Object.fromEntries(TRAFFIC_SOURCES.map((s) => [s, { $sum: { $ifNull: [`$stats.sources.${s}`, 0] } }])) } },
    ]),
    Event.find({ status: "published" }).sort({ "stats.views": -1 }).limit(5).select("title slug stats").lean(),
  ]);
  const byDay = new Map(recent.map((r) => [r.day, r]));
  const daily = keys.map((day) => ({ day, visits: byDay.get(day)?.visits ?? 0, visitors: byDay.get(day)?.visitors ?? 0 }));
  const sum = (from: number, f: "visits" | "visitors") => daily.slice(from).reduce((a, d) => a + d[f], 0);
  const today = daily[daily.length - 1];
  const yesterday = daily[daily.length - 2];
  const e = eventTotals[0] ?? { views: 0, clicks: 0, published: 0 };
  const src = sources[0] ?? {};
  return {
    visits: {
      allTime: allTime[0]?.visits ?? 0,
      since: allTime[0]?.firstDay ?? null,
      today: today.visits,
      todayVisitors: today.visitors,
      yesterday: yesterday?.visits ?? 0,
      last7: sum(days - 7, "visits"),
      prev7: daily.slice(days - 14, days - 7).reduce((a, d) => a + d.visits, 0),
      last30: sum(0, "visits"),
      visitorDays30: sum(0, "visitors"),
    },
    daily,
    engagement: {
      eventViews: e.views,
      registerClicks: e.clicks,
      clickRate: e.views ? Math.round((e.clicks / e.views) * 1000) / 10 : 0,
      saves,
      questions,
      answerRate: questions ? Math.round((answered / questions) * 100) : 0,
      inquiries,
      published: e.published,
      signups7d,
    },
    sources: TRAFFIC_SOURCES.map((s) => ({ source: s, views: Number(src[s] ?? 0) })).sort((a, b) => b.views - a.views),
    top: top.map((t) => ({ id: String(t._id), title: t.title, slug: t.slug, views: t.stats?.views ?? 0, clicks: t.stats?.registrationClicks ?? 0 })),
  };
}
