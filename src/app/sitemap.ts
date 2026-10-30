import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { sitemapEvents } from "@/server/services/events";
import { publicSettings } from "@/server/env";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const { appUrl } = publicSettings();
  const staticPages = ["", "/events", "/categories", "/organizers", "/about", "/help", "/guidelines", "/contact", "/terms", "/privacy", "/cookies", "/copyright", "/disclaimer"].map((p) => ({
    url: `${appUrl}${p}`,
    changeFrequency: p === "" || p === "/events" ? ("daily" as const) : ("monthly" as const),
    priority: p === "" ? 1 : p === "/events" ? 0.9 : 0.4,
  }));
  let events: MetadataRoute.Sitemap = [];
  try {
    events = (await sitemapEvents()).map((e) => ({ url: `${appUrl}/events/${e.slug}`, lastModified: e.updatedAt, changeFrequency: "weekly" as const, priority: 0.8 }));
  } catch (err) {
    console.error("[sitemap] could not load events", err);
  }
  return [...staticPages, ...events];
}
