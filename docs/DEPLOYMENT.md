# Deploying Event Koi for (almost) free

This setup costs nothing to start. The only optional cost is a custom domain (about USD 10 per year for a `.com`). Free plan limits change over time, so check each provider's current terms when you sign up.

| Need | Service | Free plan notes |
| --- | --- | --- |
| Hosting | **Vercel** (recommended) or Render | Vercel's free Hobby plan is for non-commercial use; move to Pro or to Render if you start charging money. Render's free plan sleeps after 15 minutes without traffic. |
| Database | **MongoDB Atlas** M0 | 512 MB storage, always on. Plenty for tens of thousands of events. |
| Images | **Cloudinary** | Free monthly credits cover a small site comfortably. Required in production. |
| Email | **Brevo** (SMTP) | About 300 emails per day on the free plan. Resend or any SMTP provider also works. |
| DNS, SSL, CDN | **Cloudflare** (optional) | Free. Recommended once you have a domain. |
| Uptime alerts | **UptimeRobot** or cron-job.org | Free. Monitor `/api/health`. |

Pick regions close to Bangladesh: **Singapore** (or Mumbai) for the database and the app.

---

## 1. MongoDB Atlas

1. Create a free account at mongodb.com/atlas and create an **M0 (free)** cluster in **AWS Singapore (ap-southeast-1)** or Mumbai.
2. *Database Access*: add a database user with a long random password and the "Read and write to any database" role.
3. *Network Access*: add `0.0.0.0/0` (Vercel and Render do not have fixed IPs on free plans). The strong password protects the database.
4. *Connect → Drivers*: copy the connection string, put the password in, and add the database name `eventkoi` before the `?`:
   `mongodb+srv://USER:PASS@cluster0.xxxxx.mongodb.net/eventkoi?retryWrites=true&w=majority`

## 2. Cloudinary (images)

1. Create a free account at cloudinary.com.
2. On the dashboard, copy the **API environment variable** (starts with `cloudinary://`). That is your `CLOUDINARY_URL`.

## 3. Brevo (email)

1. Create a free account at brevo.com.
2. *Senders, domains and IPs*: add and verify your sender email. Once you have a domain, authenticate it (add the SPF, DKIM and DMARC records Brevo shows you). This keeps your emails out of spam.
3. *SMTP & API → SMTP*: note the login and generate an SMTP key.
4. Values: `SMTP_HOST=smtp-relay.brevo.com`, `SMTP_PORT=587`, `SMTP_USER=<login>`, `SMTP_PASS=<SMTP key>`, `EMAIL_FROM="Event Koi <no-reply@yourdomain.com>"`.

## 4a. Deploy on Vercel (recommended)

1. Push this repository to GitHub (private is fine).
2. At vercel.com, *Add New → Project*, import the repository. The framework is detected automatically.
3. Add the environment variables from `.env.example`: at least `MONGODB_URI`, `APP_URL`, `CONTACT_EMAIL`, `OPERATOR_NAME`, `OPERATOR_LOCATION`, `CLOUDINARY_URL` and the `SMTP_*` / `EMAIL_FROM` values.
   - First deploy without a domain: set `APP_URL` to the `https://<project>.vercel.app` address Vercel gives you, then redeploy.
4. Deploy. `vercel.json` already pins the functions to the Singapore region (`sin1`).
5. Check `https://<your-site>/api/health` returns `{"ok":true,"db":"up"}`.

## 4b. Or deploy on Render

1. At render.com, *New → Blueprint*, connect the repository. `render.yaml` sets up a free web service in Singapore.
2. Fill in the environment variables it asks for (same list as above).
3. Free Render services sleep after 15 minutes idle, so the first visit after a quiet period takes 30 to 60 seconds. An UptimeRobot check on `/api/health` every 10 minutes keeps it awake (it fits inside the free monthly hours for one service).

## 5. First-time setup on the live database

Run these from your computer with the **production** `MONGODB_URI` (put it in `.env.local` temporarily, or prefix the command):

```bash
npm run seed
npm run create-admin -- --email you@yourdomain.com --name "Your Name" --username yourname
```

The admin password is printed once. Sign in at `/login` and change it right away in Settings.

Then run the preflight with the same production values. It checks every setting for placeholders, connects to the database, logs in to the email server, pings Cloudinary and, with `--live`, checks the deployed site and its security headers. It changes nothing.

```bash
npm run preflight -- --send-test you@gmail.com --live
```

Fix every `FAIL` line before you announce the site. The same setting checks are printed in your host's logs each time the server starts (lines beginning `[config]`).

## 6. Custom domain (optional, about USD 10 per year)

1. Buy a domain (for example from Cloudflare Registrar, Namecheap or a local `.com.bd` registrar). Students can check the GitHub Student Developer Pack for free domain and hosting offers.
2. Add it in Vercel (*Settings → Domains*) or Render (*Settings → Custom Domains*) and follow the DNS instructions.
3. Update `APP_URL` to `https://yourdomain.com` and redeploy.
4. If you put Cloudflare in front, set SSL mode to **Full (strict)** and set `TRUSTED_IP_HEADER=cf-connecting-ip` so rate limits see real visitor IPs.

## 7. Monitoring

- UptimeRobot: HTTP monitor on `https://yourdomain.com/api/health`, alert to your email.
- Vercel/Render dashboards show logs. Errors from server actions are logged with `[action]`; email failures with `[email]`.
- Optional: set `CF_ANALYTICS_TOKEN` for cookie-free Cloudflare Web Analytics.
- Optional: set `BRIGHTDATA_API_TOKEN` so organizers can import public Facebook events by link. Without it, the importer still reads other websites (schema.org data and link previews) and pasted event text. Facebook links then show a friendly message asking for the text instead.

## 8. Backups

The M0 free tier does not include Atlas's automated backups. Take a manual backup regularly (for example weekly) with MongoDB Database Tools:

```bash
mongodump --uri "$MONGODB_URI" --out backup-$(date +%F)
```

Keep backups somewhere private. They contain personal data, so delete old ones after a few months.

## Updating the site

Push to `main`. GitHub Actions runs lint, type checks, tests, a production build and a dependency audit; Vercel and Render redeploy automatically.
