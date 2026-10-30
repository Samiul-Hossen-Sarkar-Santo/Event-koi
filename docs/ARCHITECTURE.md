# Architecture and conventions

## Layers

```
Browser ──> app/ (pages, route handlers)  ──┐
        └─> actions/ (Server Actions) ──────┤──> server/services ──> server/models ──> MongoDB
                                            └──> server/storage, server/email
```

1. **`src/app`** renders pages. Pages never touch Mongoose directly; they call services.
2. **`src/actions`** are the only entry points that change data from forms. Every action:
   1. reads the session (`getCurrentUser`) and checks the role,
   2. applies a rate limit where abuse is possible,
   3. validates input with a Zod schema from `server/validation.ts`,
   4. calls a service, then `refresh()` or `redirect()`,
   5. returns an `ActionResult` (`{ ok, message }` or `{ ok: false, error, fieldErrors }`).
3. **`src/server/services`** hold the business rules (ownership checks, status transitions, notifications, emails) and return plain DTOs from `lib/types.ts`. This is the only layer that imports models, so swapping MongoDB for another database later means rewriting services, not pages.
4. **`src/server/models`** define schemas and indexes.

`lib/` is safe for the browser. Anything under `server/` imports `server-only` and can never end up in client bundles.

## Rendering model

The app uses Next.js 16 **Cache Components**. Pages render a static shell (header, footer, headings, skeletons) and stream the parts that need the database or the session inside `<Suspense>`.

Rules that keep the build happy:

- Any component that reads the database, cookies, `searchParams` or the current time starts with `await connection()` and sits inside `<Suspense>`.
- Client hooks that read the URL (`usePathname`) also sit inside `<Suspense>` (see `components/dashboard/shell.tsx`).
- Link-preview crawlers (Facebook, WhatsApp, Twitter, Google) receive metadata in the initial HTML automatically.

## Security model

| Concern | How it is handled |
| --- | --- |
| Passwords | bcrypt (12 rounds) |
| Sessions | Random 256-bit token in an `httpOnly`, `secure`, `SameSite=Lax`, `__Host-` cookie. Only its SHA-256 hash is stored, with a TTL index. Users: 30 days. Admins: 12 hours. |
| Bans and role changes | Checked on every request; sessions are deleted when status or role changes |
| CSRF | Server Actions only accept same-origin POSTs; cookies are `SameSite=Lax` |
| XSS | React escapes all output; no user HTML is ever rendered; JSON-LD is escaped; strict CSP |
| Uploads | Type detected from file bytes (JPEG/PNG/WebP only), size limits, stored on Cloudinary |
| Injection | Every input passes a Zod schema; regex input is escaped |
| Brute force and spam | MongoDB-backed rate limits per IP, email and account (`server/security/rate-limit.ts`) |
| Enumeration | Same login error for unknown email and wrong password; password reset and appeals never reveal whether an account exists |
| Open redirects | `/go/[id]` only redirects to the URL stored on the event; `next` parameters must be relative |
| Headers | CSP, HSTS, X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy (`next.config.ts`) |

## Data model

| Collection | Notes |
| --- | --- |
| `users` | Roles `user`, `organizer`, `admin`; status `active`, `suspended`, `banned`; restrictions; terms acceptance record |
| `events` | Slug, category slug, `startAt`/`endAt` (UTC), mode, status `draft`/`published`/`suspended`, bounded lists (≤ 20) for speakers, sponsors, FAQs; text index for search |
| `questions`, `sponsorinquiries`, `favorites` | Separate collections so events stay small |
| `reports`, `appeals`, `warnings`, `auditlogs` | Moderation. Audit log expires after 12 months |
| `notifications` | Expire after 6 months |
| `sessions`, `tokens`, `ratelimits` | Expire automatically through TTL indexes |
| `categories` | Admin managed; organizers can suggest new ones |

## Scaling notes

The free tiers handle a launch comfortably. When traffic grows:

1. Upgrade Atlas from M0 to a paid tier for backups and more connections.
2. Cache public reads (home page lists, categories) with `"use cache"` plus `cacheTag`, invalidated with `updateTag` in the actions that change them.
3. Move rate limiting to Redis (Upstash has a free tier) if MongoDB write volume becomes a concern.
4. Send bulk announcement emails through a queue instead of inside the request.

## Adding a feature

1. Add or extend a model in `server/models`.
2. Put the logic in a service function (with ownership and status checks).
3. Add a Zod schema in `server/validation.ts`.
4. Add a Server Action in `actions/` following the five steps above.
5. Build the page or component; wrap database reads in `<Suspense>` with `await connection()`.
6. Add a test in `tests/`.
