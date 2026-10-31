import { describe, expect, it } from "vitest";
import { parseLocalDateTime, toLocalInputValue, toIcsDate } from "@/lib/datetime";
import { escapeRegex, imageUrl, isHttpUrl, slugify } from "@/lib/utils";
import { browseSchema, eventSchema, signupSchema } from "@/server/validation";
import { readImage } from "@/server/storage";
import { safeNext } from "@/actions/helpers";

describe("datetime (Asia/Dhaka, UTC+6)", () => {
  it("parses wall-clock input as Bangladesh time", () => {
    const d = parseLocalDateTime("2026-11-08T10:00");
    expect(d?.toISOString()).toBe("2026-11-08T04:00:00.000Z");
  });
  it("round-trips to an input value", () => {
    expect(toLocalInputValue(new Date("2026-11-08T04:00:00Z"))).toBe("2026-11-08T10:00");
  });
  it("rejects invalid dates", () => {
    expect(parseLocalDateTime("2026-02-31T10:00")).toBeNull();
    expect(parseLocalDateTime("tomorrow")).toBeNull();
  });
  it("formats iCalendar timestamps", () => {
    expect(toIcsDate(new Date("2026-11-08T04:00:00Z"))).toBe("20261108T040000Z");
  });
});

describe("utils", () => {
  it("slugifies titles", () => {
    expect(slugify("Inter-University Hackathon 2026!")).toBe("inter-university-hackathon-2026");
    expect(slugify("বাংলা")).toBe("event");
  });
  it("escapes regex input", () => {
    expect(() => new RegExp(escapeRegex("(a+)+$["))).not.toThrow();
  });
  it("only accepts http(s) URLs", () => {
    expect(isHttpUrl("https://forms.gle/x")).toBe(true);
    expect(isHttpUrl("javascript:alert(1)")).toBe(false);
  });
  it("adds Cloudinary transformations only to Cloudinary URLs", () => {
    expect(imageUrl("https://res.cloudinary.com/demo/image/upload/v1/a.jpg", { w: 800 })).toContain("/upload/f_auto,q_auto,w_800,c_limit/");
    expect(imageUrl("/media/events/a.png", { w: 800 })).toBe("/media/events/a.png");
  });
  it("prevents open redirects", () => {
    expect(safeNext("/organizer")).toBe("/organizer");
    expect(safeNext("//evil.com")).toBe("/dashboard");
    expect(safeNext("https://evil.com")).toBe("/dashboard");
    expect(safeNext("/\\evil.com")).toBe("/dashboard");
  });
});

const validEvent = {
  title: "Robotics Challenge",
  summary: "A robotics challenge for university students.",
  description: "x".repeat(60),
  category: "robotics",
  startAt: "2030-01-10T10:00",
  mode: "in_person",
  venue: "Hall A",
};

describe("validation", () => {
  it("accepts a valid event", () => {
    const r = eventSchema.safeParse(validEvent);
    expect(r.success).toBe(true);
  });
  it("rejects javascript: registration links", () => {
    const r = eventSchema.safeParse({ ...validEvent, registrationUrl: "javascript:alert(1)" });
    expect(r.success).toBe(false);
  });
  it("requires a venue for in-person events and an end after the start", () => {
    expect(eventSchema.safeParse({ ...validEvent, venue: "" }).success).toBe(false);
    expect(eventSchema.safeParse({ ...validEvent, endAt: "2030-01-10T09:00" }).success).toBe(false);
  });
  it("rejects malformed list JSON and too many items", () => {
    expect(eventSchema.safeParse({ ...validEvent, faqs: "{not json" }).success).toBe(false);
    const many = JSON.stringify(Array.from({ length: 21 }, () => ({ question: "q", answer: "a" })));
    expect(eventSchema.safeParse({ ...validEvent, faqs: many }).success).toBe(false);
  });
  it("requires terms and age confirmation at signup, but not marketing consent", () => {
    const base = { name: "Rina", username: "rina_1", email: "Rina@Example.com", password: "abc12345", confirm: "abc12345" };
    expect(signupSchema.safeParse(base).success).toBe(false);
    // The two password fields must match.
    expect(signupSchema.safeParse({ ...base, confirm: "abc12346", acceptTerms: "on", ageConfirm: "on" }).success).toBe(false);
    const ok = signupSchema.safeParse({ ...base, acceptTerms: "on", ageConfirm: "on" });
    expect(ok.success).toBe(true);
    if (ok.success) {
      expect(ok.data.email).toBe("rina@example.com");
      expect(ok.data.digest).toBe(false);
    }
  });
  it("rejects reserved and invalid usernames", () => {
    const base = { name: "A", email: "a@b.co", password: "abc12345", acceptTerms: "on", ageConfirm: "on" };
    expect(signupSchema.safeParse({ ...base, name: "Admin", username: "admin" }).success).toBe(false);
    expect(signupSchema.safeParse({ ...base, name: "Abc", username: "bad name" }).success).toBe(false);
  });
  it("ignores junk in browse filters instead of failing", () => {
    expect(browseSchema.parse({ mode: "teleport", page: "-3", q: "hack" })).toEqual({ q: "hack", mode: undefined, page: undefined });
  });
});

describe("image uploads", () => {
  const file = (bytes: Uint8Array, name: string, type: string) => new File([new Uint8Array(bytes)], name, { type });
  it("accepts real PNG bytes", async () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    await expect(readImage(file(png, "a.png", "image/png"), 1024)).resolves.toMatchObject({ ext: "png" });
  });
  it("rejects HTML or SVG disguised as an image", async () => {
    const html = new TextEncoder().encode("<html><script>alert(1)</script></html>");
    await expect(readImage(file(html, "a.png", "image/png"), 1024)).rejects.toThrow(/JPG, PNG or WebP/);
    const svg = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"></svg>');
    await expect(readImage(file(svg, "a.svg", "image/svg+xml"), 1024)).rejects.toThrow();
  });
  it("enforces the size limit", async () => {
    await expect(readImage(file(new Uint8Array(2048), "a.png", "image/png"), 1024)).rejects.toThrow(/MB or smaller/);
  });
});
