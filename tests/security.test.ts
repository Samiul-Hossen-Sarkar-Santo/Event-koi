import { describe, expect, it } from "vitest";
import { ipKey, isPublicAddress, resolveClientIp } from "@/server/security/net";
import { __test } from "@/server/services/event-import";
import { checkLaunchConfig } from "@/server/launch-check";
import { inquirySchema, signupSchema } from "@/server/validation";
import { safeRedirectPath } from "@/lib/utils";

describe("importer: only public addresses", () => {
  it("accepts ordinary public addresses", () => {
    for (const ip of ["8.8.8.8", "103.4.145.245", "2606:4700:4700::1111", "::ffff:8.8.8.8"]) expect(isPublicAddress(ip), ip).toBe(true);
  });
  it("rejects private, loopback, link-local and reserved IPv4", () => {
    for (const ip of ["127.0.0.1", "10.1.2.3", "172.16.0.1", "172.31.255.255", "192.168.1.1", "169.254.169.254", "100.64.0.1", "0.0.0.0", "224.0.0.1", "255.255.255.255"]) {
      expect(isPublicAddress(ip), ip).toBe(false);
    }
  });
  it("rejects IPv6 forms that hide a private address", () => {
    for (const ip of ["::1", "::", "::ffff:127.0.0.1", "::ffff:7f00:1", "::ffff:a9fe:a9fe", "[::ffff:10.0.0.1]", "::127.0.0.1", "64:ff9b::7f00:1", "2002:7f00:1::", "2001:db8::1", "2001:0:4136:e378::1", "fe80::1", "fc00::1", "fd12:3456::1", "ff02::1"]) {
      expect(isPublicAddress(ip), ip).toBe(false);
    }
  });
  it("rejects anything that is not an IP address", () => {
    for (const v of ["", "localhost", "example.com", "1.2.3", "0x7f.1", "2130706433"]) expect(isPublicAddress(v), v).toBe(false);
  });
  it("refuses unsafe links before any request is made", () => {
    const bad = [
      "ftp://example.com/x",
      "file:///etc/passwd",
      "http://localhost/",
      "http://app.localhost/",
      "http://printer.local/",
      "http://db.internal/",
      "http://127.0.0.1/",
      "http://2130706433/",
      "http://0x7f000001/",
      "http://[::1]/",
      "http://[::ffff:127.0.0.1]/",
      "http://169.254.169.254/latest/meta-data/",
      "http://user:pass@example.com/",
      "http://example.com:8080/",
      "http://example.com:22/",
    ];
    for (const u of bad) expect(() => __test.assertPublicUrl(u), u).toThrow();
    expect(__test.assertPublicUrl("https://example.com/events/1").hostname).toBe("example.com");
  });
  it("never connects to a hostname that resolves to a private address", async () => {
    const result = await new Promise<{ err: unknown; address: unknown }>((resolve) =>
      __test.guardedLookup("localhost", { all: true }, (err, address) => resolve({ err, address })),
    );
    expect((result.err as { code?: string } | null)?.code).toBe("EK_BLOCKED");
  });
});

describe("visitor address for rate limits", () => {
  const from = (h: Record<string, string>) => (name: string) => h[name] ?? null;
  it("ignores a forged X-Forwarded-For on Vercel and Render", () => {
    expect(resolveClientIp(from({ "x-forwarded-for": "1.1.1.1", "x-vercel-forwarded-for": "203.0.113.9" }), { VERCEL: "1" })).toBe("203.0.113.9");
    expect(resolveClientIp(from({ "x-forwarded-for": "1.1.1.1, 198.51.100.7", "cf-connecting-ip": "198.51.100.7" }), { RENDER: "true" })).toBe("198.51.100.7");
    expect(resolveClientIp(from({ "x-forwarded-for": "1.1.1.1" }), { RENDER: "true" })).toBe("unknown");
  });
  it("uses only the configured header when TRUSTED_IP_HEADER is set", () => {
    const env = { TRUSTED_IP_HEADER: "CF-Connecting-IP", VERCEL: "1" };
    expect(resolveClientIp(from({ "cf-connecting-ip": "198.51.100.7", "x-forwarded-for": "1.1.1.1" }), env)).toBe("198.51.100.7");
    expect(resolveClientIp(from({ "x-forwarded-for": "1.1.1.1" }), env)).toBe("unknown");
  });
  it("falls back to X-Forwarded-For elsewhere and rejects junk", () => {
    expect(resolveClientIp(from({ "x-forwarded-for": "198.51.100.7, 10.0.0.1" }), {})).toBe("198.51.100.7");
    expect(resolveClientIp(from({ "x-forwarded-for": "<script>, 10.0.0.1" }), {})).toBe("unknown");
    expect(resolveClientIp(from({}), {})).toBe("unknown");
  });
  it("groups an IPv6 connection by its /64", () => {
    expect(ipKey("2400:c600:1234:5678:aaaa:bbbb:cccc:dddd")).toBe("2400:c600:1234:5678::/64");
    expect(ipKey("2400:c600:1234:5678::1")).toBe(ipKey("2400:c600:1234:5678:ffff:ffff:ffff:ffff"));
    expect(ipKey("::ffff:198.51.100.7")).toBe("198.51.100.7");
    expect(ipKey("not-an-ip")).toBeNull();
  });
});

describe("launch configuration check", () => {
  const good = {
    APP_URL: "https://eventkoi.app",
    MONGODB_URI: "mongodb+srv://ek:Zq8vN2mK7xT4bW9pL3sR@cluster0.abcde.mongodb.net/eventkoi?retryWrites=true",
    CONTACT_EMAIL: "hello@eventkoi.app",
    OPERATOR_NAME: "Samiul Hossen Sarkar Santo",
    SMTP_HOST: "smtp-relay.brevo.com",
    SMTP_USER: "u",
    SMTP_PASS: "p",
    EMAIL_FROM: "Event Koi <no-reply@eventkoi.app>",
    CLOUDINARY_URL: "cloudinary://1:2@demo",
  };
  it("passes a complete production configuration", () => {
    expect(checkLaunchConfig(good)).toEqual([]);
  });
  it("flags the development defaults", () => {
    const keys = checkLaunchConfig({ APP_URL: "http://localhost:3000", MONGODB_URI: "mongodb://localhost:27017/eventkoi", CONTACT_EMAIL: "support@example.com", EMAIL_FROM: "Event Koi <no-reply@yourdomain.com>" })
      .filter((i) => i.level === "error")
      .map((i) => i.key);
    expect(keys).toEqual(expect.arrayContaining(["APP_URL", "MONGODB_URI", "CONTACT_EMAIL", "SMTP_HOST", "EMAIL_FROM", "CLOUDINARY_URL"]));
  });
  it("warns about a weak database password and a forgeable IP header", () => {
    const issues = checkLaunchConfig({ ...good, MONGODB_URI: "mongodb+srv://ek:short@cluster0.abcde.mongodb.net/?retryWrites=true", TRUSTED_IP_HEADER: "x-forwarded-for" });
    expect(issues.filter((i) => i.key === "MONGODB_URI")).toHaveLength(2);
    expect(issues.some((i) => i.key === "TRUSTED_IP_HEADER")).toBe(true);
    expect(issues.every((i) => i.level === "warning")).toBe(true);
  });
});

describe("names cannot carry links into emails", () => {
  const base = { username: "rahim_1", email: "rahim@example.com", password: "passw0rd1", confirm: "passw0rd1", acceptTerms: "on", ageConfirm: "on" };
  it("accepts ordinary names in English and Bangla", () => {
    for (const name of ["Rahim Uddin", "মোঃ রহিম উদ্দিন", "O'Brien-Smith Jr."]) expect(signupSchema.safeParse({ ...base, name }).success, name).toBe(true);
  });
  it("rejects links and markup", () => {
    for (const name of ["Visit https://evil.example", "www.evil.example", "evil.example://x", "<b>Rahim</b>", "Rahim\nBcc: x"]) {
      expect(signupSchema.safeParse({ ...base, name }).success, name).toBe(false);
    }
  });
});

describe("importer: fetching", () => {
  it("decodes compressed pages, reports redirects, and enforces the size cap and timeout", async () => {
    const http = await import("node:http");
    const zlib = await import("node:zlib");
    const server = http.createServer((req, res) => {
      if (req.url === "/gzip") {
        res.writeHead(200, { "content-type": "text/html; charset=utf-8", "content-encoding": "gzip" });
        res.end(zlib.gzipSync("<title>Hello</title>"));
      } else if (req.url === "/redirect") {
        res.writeHead(302, { location: "http://169.254.169.254/latest/meta-data/" });
        res.end();
      } else if (req.url === "/bomb") {
        // 5 MB of zeros compresses to a few kilobytes: the cap must apply to the decoded size.
        res.writeHead(200, { "content-type": "text/html", "content-encoding": "gzip" });
        res.end(zlib.gzipSync(Buffer.alloc(5 * 1024 * 1024)));
      } else if (req.url === "/slow") {
        res.writeHead(200, { "content-type": "text/html" });
        res.write("<title>");
      } else {
        res.writeHead(404);
        res.end();
      }
    });
    await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
    const port = (server.address() as { port: number }).port;
    const get = (path: string, timeoutMs = 5000) => __test.guardedGet(new URL(`http://127.0.0.1:${port}${path}`), { maxBytes: 1024 * 1024, accept: "text/html", timeoutMs });
    try {
      const page = await get("/gzip");
      expect(page.status).toBe(200);
      expect(page.type).toContain("text/html");
      expect(page.body.toString("utf8")).toBe("<title>Hello</title>");

      const redirect = await get("/redirect");
      expect(redirect.status).toBe(302);
      // The caller re-checks every redirect target, and this one is refused.
      expect(() => __test.assertPublicUrl(redirect.location!)).toThrow();

      await expect(get("/bomb")).rejects.toThrow(/too large/i);
      await expect(get("/slow", 300)).rejects.toThrow();
      expect((await get("/missing")).status).toBe(404);
    } finally {
      server.closeAllConnections();
      await new Promise((r) => server.close(r));
    }
  });
});

describe("redirect after sign-in stays on this site", () => {
  it("accepts ordinary paths", () => {
    for (const p of ["/dashboard", "/events/bup-hackathon?ref=1", "/organizer/events/new"]) expect(safeRedirectPath(p), p).toBe(p);
  });
  it("refuses anything a browser could read as another website", () => {
    for (const p of ["https://evil.example", "//evil.example", "/\\evil.example", "/\t/evil.example", "/\n/evil.example", "evil", "", null, 5, "/" + "a".repeat(400)]) {
      expect(safeRedirectPath(p), String(p)).toBeNull();
    }
  });
});

describe("sponsor inquiries cannot carry links in the company name", () => {
  const base = { contactName: "Karim Ahmed", email: "karim@example.com", message: "We would like to sponsor this event as a gold partner." };
  it("accepts a normal company and rejects a link", () => {
    expect(inquirySchema.safeParse({ ...base, company: "Pran-RFL Group" }).success).toBe(true);
    expect(inquirySchema.safeParse({ ...base, company: "Win a prize at http://evil.example" }).success).toBe(false);
  });
});
