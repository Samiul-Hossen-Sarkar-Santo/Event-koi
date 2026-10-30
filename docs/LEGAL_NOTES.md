# Legal pages: notes and what to review

**Important:** these documents were drafted to match how Event Koi actually works, using publicly reported information about Bangladeshi law as of October 2026. They are a strong starting point, not legal advice. Have them reviewed by a lawyer qualified in Bangladesh before you charge money, sign sponsorship deals, or grow large.

## What exists

| Page | Path | Purpose |
| --- | --- | --- |
| Terms of Service | `/terms` | The contract with users. Platform-only role, organizer obligations, content licence, acceptable use, moderation, disclaimers, liability cap, indemnity, Bangladeshi law and Dhaka courts |
| Privacy Policy | `/privacy` | What data is collected, why (with legal basis), who sees it, processors, transfers abroad, retention table, user rights, children, security, breach notice |
| Community Guidelines | `/guidelines` | What can be posted, enforcement ladder |
| Cookie Policy | `/cookies` | One strictly necessary session cookie; no tracking cookies |
| Copyright and Takedown Policy | `/copyright` | Notice and counter-notice process, repeat infringers |
| Event Disclaimer | `/disclaimer` | Event Koi does not run events or take payments; scam warnings |

## How the product backs up the policies

- Signup requires ticking agreement to the Terms and Guidelines plus acknowledgement of the Privacy Policy, and a separate age/guardian confirmation. Optional marketing email consent is a separate, unticked box. The accepted version and time are stored on the user (`terms.version`, `terms.acceptedAt`).
- Users can export all their data (JSON) and delete their account themselves from Settings. Questions they asked are anonymised; organizer events are deleted.
- Retention periods in the Privacy Policy are enforced by TTL indexes (sessions, tokens, rate limits, notifications, audit log).
- Public pages never expose emails or phone numbers unless an organizer chooses to publish contact details. Public answers show only the asker's first name.
- Organizers must confirm they are authorised and hold image rights before publishing their first event.
- Every event page and the footer state that Event Koi does not run events or handle payments.

## Fill in before launch

Set these environment variables; the legal pages read them:

- `OPERATOR_NAME`: the person or registered business that runs Event Koi. If you register a business (sole proprietorship or company), use its legal name.
- `OPERATOR_LOCATION`: at least city and country. A full postal address is better once you have one.
- `CONTACT_EMAIL`: a monitored inbox for privacy requests, takedown notices and legal mail.

When you change a document materially, update `legalVersion` and `legalEffectiveDate` in `src/config/site.ts` and notify users (the Terms promise 14 days' notice for material changes).

## Points to ask a lawyer about

1. **Personal Data Protection Ordinance, 2025.** Reported as gazetted in November 2025 with an 18-month transition period (to about May 2027). Its status after the 2026 parliament, the regulator (National Data Governance Authority), any registration duty for data fiduciaries, data classification and localisation rules, and breach-notice deadlines should be confirmed. The policy is written to meet its reported core requirements: informed consent, purpose limitation, a privacy notice listing purposes, retention, recipients and how to withdraw consent, parental consent for children, breach notification, and user rights.
2. **Cross-border transfers.** Atlas, Cloudinary, Brevo and the host store data outside Bangladesh. Check whether any of your data counts as "confidential" or "restricted" under the classification rules (it should not, as no sensitive data is collected) and whether an adequacy list has been published.
3. **Cyber Security Ordinance, 2025.** Confirm any platform duties for responding to content removal requests from authorities.
4. **Minors.** Science fairs and olympiads attract school students. The age floor is 13 with guardian permission under 18. Confirm this suits the PDPO's children's provisions.
5. **Liability cap** (BDT 5,000) and **indemnity** wording under the Contract Act, 1872 and consumer protection law.
6. **Trademark.** Consider registering "Event Koi" with the Department of Patents, Designs and Trademarks once the brand is established.
7. **Business registration and tax.** A trade licence and TIN become relevant once you earn money (sponsorships, featured listings).

## Things to do as an operator

- Reply to privacy requests within 30 days and keep a simple log of them.
- If you ever have a data breach, act fast: secure the system, notify the regulator and affected users as the law requires, and record what happened.
- Do not add advertising, tracking pixels or new data collection without updating the Privacy Policy and Cookie Policy first.
