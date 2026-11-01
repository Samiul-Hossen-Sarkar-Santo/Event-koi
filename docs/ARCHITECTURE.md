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
| Passwords | scrypt (N=16384, r=8, p=1) with a random salt, run off the main thread. Old bcrypt hashes still verify. |
| Sessions | Random 256-bit token in an `httpOnly`, `secure`, `SameSite=Lax`, `__Host-` cookie. Only its SHA-256 hash is stored, with a TTL index. Users: 30 days (or a browser-session cookie of at most a day when "Keep me signed in" is off). Admins: 12 hours. |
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

## Languages (English and Bangla)

- Every page lives under `src/app/[lang]`. URLs stay clean (`/events`, not `/bn/events`): `src/proxy.ts` picks the language from the `ek_lang` cookie (or the browser's Accept-Language on the first visit) and rewrites internally. Visiting `/bn/...` or adding `?lang=bn` sets the cookie and redirects to the clean URL.
- English text is the translation key. Server components call `const { t, lang } = await getT()`, client components call `useT()`. Form fields, buttons, alerts, badges, page headers and empty states translate plain-string props themselves.
- Bangla lives in `src/i18n/bn.ts`. Keys may contain `{placeholders}`; already formatted messages from the server (for example rate-limit errors) are matched against those templates. Run `npm run i18n:check` after adding UI text: it lists every string without a Bangla translation.
- Dates and numbers: pass `lang` to the helpers in `lib/datetime.ts` (Bangla digits and month names).
- Emails use the language saved on the account (`user.locale`), which follows the last language the person picked.
- Legal pages keep the full English text (the binding version) with a plain-language Bangla summary on top.

## Theme

Light, dark or system. The choice is stored in `localStorage` (`ek_theme`) and applied by a tiny inline script before the first paint. Dark mode remaps the colour palette in `globals.css`, so components use the normal Tailwind colours and semantic tokens (`bg-surface`, `bg-primary`, `bg-night`).

## Event importer

`src/lib/event-import.ts` (pure, unit-tested) turns pasted text, a web page's schema.org/Open Graph data or a Bright Data Facebook record into a draft. `src/server/services/event-import.ts` fetches links with SSRF protection (public IPs only, redirects re-checked, size and time limits). Nothing is saved: the draft pre-fills the normal event form, which the organizer reviews and publishes.

## Auth across tabs

`components/layout/auth-sync.tsx` broadcasts the signed-in user id over a `BroadcastChannel` and re-checks `/api/session` when a tab becomes visible, so every tab follows the latest sign-in or sign-out.

## Who can change an event (anti-scam rules)

- Only the organizer who created an event can edit it (admins included: an admin can edit only events they organized themselves). Edits stay allowed at any time so details can be corrected.
- Organizers can unpublish an event on their own only within 24 hours of first publishing it (`UNPUBLISH_WINDOW_MS`, checked on the server in `updateEvent`). After that they send a request.
- Organizers can never delete an event on their own. They send a request with a reason.
- Requests land in **Admin → Requests**. Approving unpublishes or deletes; declining keeps the event live. The organizer gets a notification either way and can cancel a pending request.
- Admins can suspend, restore or delete any event directly from **Admin → Events**; the organizer is notified with the reason.
- Account deletion: participants (no events) are deleted immediately. Anyone who has organized an event gets a pending request instead, reviewed in **Admin → Requests**. If it looks like a scam, decline and suspend or ban the account so the events stay as evidence.
- Banning an organizer suspends all their live events at once (kept as evidence, hidden from the public). Lifting the ban restores exactly those events.

## Event teams (co-organizers)

Each event has one owner (`Event.organizer`, shown publicly) and an optional `team` of up to 10
people, each with a role. The rules live in `src/lib/event-team.ts`; database work in
`src/server/services/event-team.ts`; the page is `/organizer/events/[id]/team`.

| Role | Can |
| --- | --- |
| Owner | everything: edit, Q&A, sponsor inquiries, stats, manage the whole team, hand the event over, ask an admin to unpublish or delete |
| Event admin | edit, Q&A, sponsor inquiries, stats, add or remove moderators |
| Event moderator | Q&A and stats |

- Team members need an active organizer account with a confirmed email.
- Handing over makes a team member the owner; the previous owner stays as an event admin. Questions and sponsor inquiries move with the event.
- New questions and inquiries notify the owner and every team member allowed to handle them.
- When an owner deletes their account, events with a team pass to the first event admin (or moderator) instead of being deleted.
- To claim a listing you added for someone else: add them to the team, then hand it over.

## Site traffic

`VisitBeacon` posts to `/api/visit` once per browser tab session. Bots and admins are not counted,
and one address can add at most 60 visits an hour. Unique visitors are counted per day with the same
one-way visitor hash used for event views, kept for 2 days (`SiteVisitor`); daily totals
(`SiteDailyStat`) are kept forever. The admin overview shows the totals, a 30-day chart, engagement and
traffic sources.

## First-visit welcome

`WelcomeDialog` opens once per browser (localStorage `ek_welcome_seen`) with the community note and
the notice for organizers whose events were added before launch.
