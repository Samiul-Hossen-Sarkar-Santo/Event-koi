# Event Koi?!

**One place. All events. No stress.**

Event Koi is a central hub for hackathons, programming contests, business competitions, quizzes, olympiads, science fairs, workshops and more in Bangladesh. Organizers post events for free and link to their own registration forms; students discover them, save them, ask questions and never miss a deadline.

## Features

- **English and Bangla:** the whole interface, emails and notifications in both languages (switch from the header), with Bangla digits and dates.
- **Light and dark mode:** follows the device by default, switchable from the header.
- **Discover:** search, filter by category, date, format and open registration; category pages; organizer profiles.
- **Event pages:** rich details (prizes, rules, schedule, speakers, sponsors, FAQs), deadline, map link, add to calendar, share buttons, link previews on Facebook/WhatsApp, structured data for Google.
- **Participants:** save events, ask organizers questions, notifications, profile, data export and account deletion.
- **Organizers:** import an event from a Facebook link, another website or pasted text to pre-fill the form; create/edit/draft/unpublish/delete events with cover images, Q&A inbox with public answers, sponsor inquiries, analytics (views, registration clicks, saves).
- **Admins:** moderation queue (reports), event suspension and removal, user suspension/ban/restrictions/warnings/roles, appeals, categories and organizer suggestions, announcements, audit log.
- **Security:** hashed passwords, revocable database sessions, immediate effect of bans, rate limiting, upload validation by file content, strict headers and CSP, CSRF protection, no data leaks in public pages.
- **Legal:** Terms of Service, Privacy Policy, Community Guidelines, Cookie Policy, Copyright and Takedown Policy, Event Disclaimer, signup consent records.

## Speed

`npm run dev` compiles each page the first time you open it, so clicks feel slow in development. Judge speed with a production build: `npm run build && npm start` (pages respond in tens of milliseconds).

## Tech stack

Next.js 16 (App Router, Cache Components, Server Actions) · React 19 · TypeScript · Tailwind CSS 4 · MongoDB with Mongoose 9 · Zod · Cloudinary · Nodemailer · Vitest.

## Quick start (local)

Requirements: Node.js 22.12 or newer (the latest Node 22 LTS or Node 24 is recommended) and a MongoDB database (a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster or a local MongoDB).

```bash
npm install
cp .env.example .env.local     # then set MONGODB_URI (and APP_URL=http://localhost:3000)
npm run seed                   # default categories
npm run seed:demo              # optional: demo organizer, participant and sample events
npm run create-admin -- --email you@example.com --name "Your Name" --username yourname
npm run dev                    # http://localhost:3000
```

On Windows PowerShell, quote the `--` separator, otherwise npm swallows the flags:
`npm run create-admin '--' --email you@example.com --name "Your Name" --username yourname`

In development, emails (confirmation, password reset) are printed in the terminal instead of being sent, and uploaded images are stored in `./.uploads`.

Demo accounts from `seed:demo`: `organizer@demo.test` and `student@demo.test`, password `demo-pass-123`.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` / `npm start` | Production build and server |
| `npm test` | Unit and service tests (uses an in-memory MongoDB) |
| `npm run lint` / `npm run typecheck` | Code quality checks |
| `npm run seed` | Create default categories |
| `npm run seed:demo` | Sample data for development (refuses in production) |
| `npm run create-admin -- --email …` | Create an admin, or promote an existing account |

## Project structure

```
src/
  app/            Pages, layouts and route handlers (one folder per URL)
  actions/        Server Actions: auth, validation, rate limits, then call services
  server/
    services/     Business logic. The only layer that talks to the database
    models/       Mongoose schemas and indexes
    auth/         Sessions and password hashing
    security/     Rate limiting, request info
    storage/      Image uploads (Cloudinary or local)
    email/        Mailer and email templates
    validation.ts Zod schemas for every form
  components/     UI building blocks, forms, layout
  lib/            Shared helpers safe for the browser (dates, constants, types)
scripts/          CLI scripts (seed, create-admin)
tests/            Vitest tests
docs/             Deployment, launch checklist, architecture, legal notes
```

## Documentation

- [Deploying for free](docs/DEPLOYMENT.md)
- [Launch checklist](docs/LAUNCH_CHECKLIST.md)
- [Architecture and conventions](docs/ARCHITECTURE.md)
- [Legal pages: notes and what to review](docs/LEGAL_NOTES.md)

## License

Proprietary. All rights reserved.
