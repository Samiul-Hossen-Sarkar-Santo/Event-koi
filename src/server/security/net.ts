/**
 * Pure IP address helpers (no network access), shared by the importer's SSRF
 * guard and the rate limiter. Kept separate so they are easy to test.
 */
import { isIP } from "node:net";

/** Expand an IPv6 address to its 8 groups (numbers), or null if it is not IPv6. */
export function ipv6Groups(input: string): number[] | null {
  let ip = input.trim().toLowerCase().replace(/^\[|\]$/g, "");
  const zone = ip.indexOf("%");
  if (zone !== -1) ip = ip.slice(0, zone);
  if (isIP(ip) !== 6) return null;
  // A trailing dotted IPv4 part ("::ffff:127.0.0.1") counts as two groups.
  const lastColon = ip.lastIndexOf(":");
  const tail = ip.slice(lastColon + 1);
  if (tail.includes(".")) {
    const [a, b, c, d] = tail.split(".").map(Number);
    ip = `${ip.slice(0, lastColon + 1)}${((a << 8) | b).toString(16)}:${((c << 8) | d).toString(16)}`;
  }
  const [head, rest] = ip.split("::");
  const left = head ? head.split(":") : [];
  const right = rest ? rest.split(":") : [];
  const fill = ip.includes("::") ? Array(Math.max(0, 8 - left.length - right.length)).fill("0") : [];
  const groups = [...left, ...fill, ...right].map((g) => parseInt(g, 16));
  return groups.length === 8 && groups.every((g) => Number.isInteger(g) && g >= 0 && g <= 0xffff) ? groups : null;
}

function isPublicIPv4(ip: string): boolean {
  const [a, b, c] = ip.split(".").map(Number);
  return !(
    a === 0 || // "this network"
    a === 10 || // private
    a === 127 || // loopback
    (a === 100 && b >= 64 && b <= 127) || // carrier-grade NAT
    (a === 169 && b === 254) || // link-local, cloud metadata
    (a === 172 && b >= 16 && b <= 31) || // private
    (a === 192 && b === 168) || // private
    (a === 192 && b === 0) || // IETF protocol assignments, documentation
    (a === 192 && b === 88 && c === 99) || // 6to4 relay
    (a === 198 && (b === 18 || b === 19)) || // benchmarking
    (a === 198 && b === 51 && c === 100) || // documentation
    (a === 203 && b === 0 && c === 113) || // documentation
    a >= 224 // multicast, reserved, broadcast
  );
}

/**
 * True only for addresses on the public internet. Anything private, loopback,
 * link-local, reserved, or an IPv6 form that tunnels or embeds an IPv4 address
 * (other than a public IPv4-mapped one) is rejected. Unknown input is rejected.
 */
export function isPublicAddress(input: string): boolean {
  const ip = input.trim().replace(/^\[|\]$/g, "");
  if (isIP(ip) === 4) return isPublicIPv4(ip);
  const g = ipv6Groups(ip);
  if (!g) return false;
  // IPv4-mapped (::ffff:a.b.c.d, also written ::ffff:7f00:1): judge the IPv4 address inside.
  if (g.slice(0, 5).every((x) => x === 0) && g[5] === 0xffff) {
    return isPublicIPv4(`${g[6] >> 8}.${g[6] & 0xff}.${g[7] >> 8}.${g[7] & 0xff}`);
  }
  // Only global unicast (2000::/3) is public...
  if (g[0] < 0x2000 || g[0] > 0x3fff) return false;
  // ...minus Teredo (2001::/32), documentation (2001:db8::/32) and 6to4 (2002::/16), which wrap other addresses.
  if (g[0] === 0x2001 && (g[1] === 0 || g[1] === 0xdb8)) return false;
  if (g[0] === 0x2002) return false;
  return true;
}

/**
 * A stable key for rate limiting by network address. IPv4 is used as is. IPv6 is
 * cut to its /64, because one home or phone connection owns a whole /64 and could
 * otherwise dodge limits by hopping between addresses. Returns null for non-IPs.
 */
export function ipKey(input: string | null | undefined): string | null {
  const ip = (input ?? "").trim().replace(/^\[|\]$/g, "");
  if (isIP(ip) === 4) return ip;
  const g = ipv6Groups(ip);
  if (!g) return null;
  if (g.slice(0, 5).every((x) => x === 0) && g[5] === 0xffff) return `${g[6] >> 8}.${g[6] & 0xff}.${g[7] >> 8}.${g[7] & 0xff}`;
  return `${g.slice(0, 4).map((x) => x.toString(16)).join(":")}::/64`;
}

type HeaderGetter = (name: string) => string | null | undefined;

/**
 * Work out the visitor's address from proxy headers without trusting anything the
 * visitor can set themselves.
 *
 * - TRUSTED_IP_HEADER set: only that header is used (for example cf-connecting-ip
 *   when your own Cloudflare zone is in front).
 * - Vercel: x-vercel-forwarded-for / x-real-ip are written by Vercel's edge.
 * - Render: every service sits behind Cloudflare, which writes cf-connecting-ip.
 *   Render appends to X-Forwarded-For instead of replacing it, so its first entry
 *   can be forged and is not used.
 * - Anywhere else (local development, your own server): first X-Forwarded-For entry.
 */
export function resolveClientIp(get: HeaderGetter, env: Record<string, string | undefined> = process.env): string {
  const first = (name: string) => ipKey((get(name) ?? "").split(",")[0]);
  const custom = env.TRUSTED_IP_HEADER?.trim().toLowerCase();
  if (custom) return first(custom) ?? "unknown";
  if (env.VERCEL) return first("x-vercel-forwarded-for") ?? first("x-real-ip") ?? first("x-forwarded-for") ?? "unknown";
  if (env.RENDER) return first("cf-connecting-ip") ?? first("true-client-ip") ?? "unknown";
  return first("x-forwarded-for") ?? first("x-real-ip") ?? "unknown";
}
