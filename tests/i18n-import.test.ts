import { describe, expect, it } from "vitest";
import { bn } from "@/i18n/bn";
import { makeT, translate } from "@/i18n/translate";
import { findDate, parseEventHtml, parseEventText, fromBrightData, isFacebookUrl } from "@/lib/event-import";
import { formatDate, formatNumber } from "@/lib/datetime";

describe("Bangla translations", () => {
  it("keeps every {placeholder} of the English key", () => {
    for (const [key, value] of Object.entries(bn)) {
      const want = [...key.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
      const got = [...value.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
      expect(got, key).toEqual(want);
    }
  });

  it("translates direct keys, variables and already formatted messages", () => {
    const t = makeT("bn");
    expect(t("Sign in")).toBe("সাইন ইন");
    expect(t("Page {page} of {total}", { page: 2, total: 5 })).toBe("পেজ ২ / ৫");
    // A server message that arrives fully formatted still translates.
    expect(t("Too many attempts. Please try again in 7 minutes.")).toBe("অনেকবার চেষ্টা করা হয়েছে। ৭ মিনিট পরে আবার চেষ্টা করুন।");
    expect(t("Not a known string")).toBe("Not a known string");
    expect(translate("en", "Hi, {name}!", { name: "Santo" })).toBe("Hi, Santo!");
  });

  it("does not let short templates swallow unrelated text", () => {
    expect(translate("bn", "in robotics")).toBe("in robotics");
  });

  it("formats dates and numbers in Bangla", () => {
    expect(formatNumber(1250, "bn")).toBe("১,২৫০");
    expect(formatDate(new Date("2026-11-15T04:00:00Z"), "bn")).toMatch(/নভে/);
    expect(formatDate("not a date", "bn")).toBe("");
  });
});

describe("event importer", () => {
  const now = new Date("2026-10-31T06:00:00Z");

  it("reads dates, ranges and Bangla digits in Bangladesh time", () => {
    const a = findDate("Saturday, November 15, 2026 at 10:00 AM – 5:00 PM", now)!;
    expect(a.start.toISOString()).toBe("2026-11-15T04:00:00.000Z");
    expect(a.end!.toISOString()).toBe("2026-11-15T11:00:00.000Z");
    const b = findDate("২০-২১ নভেম্বর ২০২৬", now)!;
    expect(b.start.toISOString()).toBe("2026-11-19T18:00:00.000Z");
    expect(findDate("Deadline: 10 November 2026", now)!.start.toISOString()).toBe("2026-11-09T18:00:00.000Z");
  });

  it("turns a pasted Facebook post into a draft", () => {
    const e = parseEventText(
      `BUP Inter-University Hackathon 2026
Saturday, November 15, 2026 at 9:00 AM – 9:00 PM
📍 Venue: Main Auditorium, BUP, Mirpur, Dhaka

Get ready for 12 hours of building! Teams from all over Bangladesh will compete for the title.

Registration Deadline: 10 November 2026
Registration fee: BDT 500 per team
Team size: 2 to 4 members
Register here: https://forms.gle/abc123XYZ`,
      now,
    );
    expect(e.title).toBe("BUP Inter-University Hackathon 2026");
    expect(e.startAt).toBe("2026-11-15T03:00:00.000Z");
    expect(e.registrationDeadline).toBe("2026-11-10T17:59:00.000Z");
    expect(e.venue).toBe("Main Auditorium, BUP, Mirpur, Dhaka");
    expect(e.city).toBe("Dhaka");
    expect(e.mode).toBe("in_person");
    expect(e.fee).toBe("BDT 500 per team");
    expect(e.teamSize).toBe("2 to 4 members");
    expect(e.registrationUrl).toBe("https://forms.gle/abc123XYZ");
    expect(e.category).toBe("hackathon");
    expect(e.summary).toMatch(/^Get ready/);
  });

  it("reads schema.org Event data from a web page", () => {
    const e = parseEventHtml(
      `<script type="application/ld+json">{"@type":"Event","name":"Dhaka Quiz Fest","startDate":"2026-12-01T10:00","location":{"@type":"Place","name":"TSC","address":{"addressLocality":"Dhaka"}},"offers":{"price":0,"url":"https://x.example/reg"},"image":"/c.jpg"}</script>`,
      "https://example.com/e",
      now,
    );
    expect(e).toMatchObject({ title: "Dhaka Quiz Fest", startAt: "2026-12-01T04:00:00.000Z", venue: "TSC, Dhaka", fee: "Free", registrationUrl: "https://x.example/reg", imageUrl: "https://example.com/c.jpg", category: "quiz" });
  });

  it("maps a Bright Data Facebook record", () => {
    const e = fromBrightData({ name: "Robo Wars", description: "A robot fight.", start_date: "2026-12-05T04:00:00.000Z", location: "BUET", address: "Dhaka 1000", is_online: false, ticket_url: "https://t.example", cover_photo: "https://img.example/a.jpg" }, now);
    expect(e).toMatchObject({ title: "Robo Wars", startAt: "2026-12-05T04:00:00.000Z", venue: "BUET, Dhaka 1000", city: "Dhaka", mode: "in_person", registrationUrl: "https://t.example", imageUrl: "https://img.example/a.jpg", category: "robotics" });
  });

  it("recognises Facebook links", () => {
    expect(isFacebookUrl("https://www.facebook.com/events/123")).toBe(true);
    expect(isFacebookUrl("https://fb.me/e/abc")).toBe(true);
    expect(isFacebookUrl("https://notfacebook.com/events/1")).toBe(false);
  });
});
