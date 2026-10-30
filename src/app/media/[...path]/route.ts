import { readFile } from "node:fs/promises";
import path from "node:path";
import { connection } from "next/server";

const TYPES: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };

/**
 * Serves locally stored uploads (development, or self-hosting with a persistent disk).
 * In production with Cloudinary, images are served from Cloudinary's CDN instead.
 */
export async function GET(_req: Request, ctx: RouteContext<"/media/[...path]">) {
  await connection();
  const { path: parts } = await ctx.params;
  const rel = parts.join("/");
  const m = /^(events|avatars)\/[A-Za-z0-9_-]+\.(jpg|png|webp)$/.exec(rel);
  if (!m) return new Response("Not found", { status: 404 });
  try {
    const data = await readFile(path.join(process.cwd(), ".uploads", m[1], path.basename(rel)));
    return new Response(new Uint8Array(data), {
      headers: {
        "Content-Type": TYPES[m[2]],
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; sandbox",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
