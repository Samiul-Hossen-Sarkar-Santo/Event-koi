import { describe, expect, it } from "vitest";
import { classifySource } from "@/lib/traffic";

describe("traffic sources", () => {
  it("prefers utm_source, then the referring site", () => {
    expect(classifySource("https://l.facebook.com/l.php?u=x", null, "eventkoi.app")).toBe("facebook");
    expect(classifySource("https://lm.facebook.com/", null, null)).toBe("facebook");
    expect(classifySource(null, "whatsapp", null)).toBe("whatsapp");
    expect(classifySource("https://www.google.com.bd/", null, null)).toBe("google");
    expect(classifySource("https://www.linkedin.com/feed/", null, null)).toBe("linkedin");
    expect(classifySource("https://eventkoi.app/events", null, "eventkoi.app")).toBe("eventkoi");
    expect(classifySource("https://someblog.example/post", null, "eventkoi.app")).toBe("other");
    expect(classifySource(null, null, "eventkoi.app")).toBe("direct");
    expect(classifySource("not a url", null, null)).toBe("direct");
    expect(classifySource("https://evil-facebook.com/", null, null)).toBe("other");
  });
});
