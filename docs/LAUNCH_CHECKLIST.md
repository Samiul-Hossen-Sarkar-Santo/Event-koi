# Launch checklist

Tick these off before you announce Event Koi publicly.

## Configuration

- [ ] `npm run preflight -- --send-test you@gmail.com --live` prints "Nothing blocking launch" (see `docs/DEPLOYMENT.md`, step 5).
- [ ] `.env.local` on your computer points back at the local database after you finish (so you never seed or test against production by accident).

- [ ] `APP_URL` is the final `https://` address (emails, share links and the sitemap use it).
- [ ] `OPERATOR_NAME`, `OPERATOR_LOCATION` and `CONTACT_EMAIL` are real. They appear in the Terms, Privacy Policy, contact page and every email. Use an address you actually read.
- [ ] `CLOUDINARY_URL` is set (uploads are refused in production without it).
- [ ] SMTP is set and a test email arrives in Gmail's inbox, not spam (sign up with a fresh address and check the confirmation email).
- [ ] Your sending domain has SPF, DKIM and DMARC records.
- [ ] `npm run seed` and `npm run create-admin` were run against the production database. The admin password has been changed.
- [ ] Atlas user password is long and random. Nobody else has the connection string.

## Smoke test on the live site

- [ ] Sign up as a participant, confirm email, save an event, ask a question.
- [ ] Sign up as an organizer, confirm email, post an event with a cover image, edit it, save a draft.
- [ ] Share an event link in Messenger or WhatsApp and check the preview shows title, description and image (Facebook's Sharing Debugger can refresh a cached preview).
- [ ] "Register now" opens the organizer's form; "Add to calendar" downloads a file.
- [ ] Forgot password email works and the link works once.
- [ ] As admin: resolve a report, suspend and restore an event, send yourself an announcement.
- [ ] `/api/health`, `/sitemap.xml` and `/robots.txt` load.
- [ ] Check the site on a phone.

## Content before you announce

- [ ] Seed 30 to 50 real upcoming events (with the organizers' permission or from their public posts, linking to their own registration pages). An empty site does not get a second visit.
- [ ] Recruit 5 to 10 clubs as founding organizers; help them post their first event.
- [ ] Read the legal pages once more and have them reviewed (see `docs/LEGAL_NOTES.md`).
- [ ] Submit the sitemap in Google Search Console.

## After launch

- [ ] UptimeRobot monitor on `/api/health`.
- [ ] Weekly: check the admin reports and appeals queue, back up the database.
- [ ] Monthly: `npm outdated` and `npm audit`, update dependencies, check free plan usage (Atlas storage, Cloudinary credits, Brevo daily limit).
