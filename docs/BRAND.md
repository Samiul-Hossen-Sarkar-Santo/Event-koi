# Event Koi?! brand notes

## The idea
"Koi" (কই) is Bangla for "where?", and a koi is also a fish. "Event koi?!" is the question students shout into group chats: where's the event?! The site answers it. The logo is a koi curled into a question mark, chasing the dot (the event).

## Logo
- Mark: `LogoMark` in `src/components/layout/logo.tsx` (variants: `tile` for the app icon and header, `plain` for light grounds, `mono` for one colour). The favicon is `src/app/icon.svg` (same as `public/icon.svg`).
- Wordmark: "Event Koi?!" set in Big Shoulders 800, uppercase; the "?!" is koi red.
- The fish shapes were generated once from a centre line (question-mark curve) with a body-width profile, kohaku patches clipped to the body. Keep them as plain paths; do not redraw by hand.

## Colour (koi pond)
| Role | Light | Notes |
| --- | --- | --- |
| Ground (pond mist) | `#f1f3ef` | `canvas` |
| Surface | `#ffffff` | cards, panels |
| Ink | `#0e1a16` | text, primary buttons |
| Koi red field | `#f04e2e` | hero and poster fields, with ink text |
| Koi red action | `#da2b1f` | the one big call to action, links (`#a8231a`) |
| Pond green | `#0f3b31` | dark bands, footer |
| Golden koi | `#ffc83d` | highlights: deadlines, "closing soon" |
| Poster extras | lotus `#f6a6b8`, lagoon `#8fd0c6` | only on event posters (`src/components/events/poster.ts`) |

Dark theme keeps the same roles (see `.dark` in `src/app/globals.css`).

## Type
- Display: Big Shoulders (800, uppercase, tight). Bangla display: Anek Bangla, condensed (`wdth 75`) and heavy.
- Text: Public Sans; Bangla text: Anek Bangla at normal width.
- Use `.font-display` for poster headings. Bangla display line height is forced to 1.22 so vowel signs never collide.

## Shapes and motion
- Buttons and chips are fully round; cards and panels use one radius (`rounded-card`, 20px).
- No shadows on things at rest, no gradients, no hairline dividers on public pages.
- Motion: sections rise in as they scroll into view (CSS scroll timelines, content stays visible without them), the header takes the colour of the section under it, buttons sink a little when pressed, the koi swims. Everything respects reduced motion.

## Voice
- English: short, warm, a little cheeky. Say real things ("Registration closes soon for these").
- Bangla: "তুমি" on public, playful pages (home, browse, event pages for visitors, participant dashboard, sign in); "আপনি" in the organizer studio, admin, legal pages, warnings and emails. Prefer everyday words people actually use (রেজিস্ট্রেশন, এডিট, পাবলিশ, ড্রাফট, সেভ, ডেডলাইন) over formal ones (নিবন্ধন, সম্পাদনা, প্রকাশ, খসড়া). Translate the meaning, not the words.

## Photo credits
All photographs and footage are openly licensed from Wikimedia Commons; the list lives in `src/config/media.ts` and is shown on /about#credits.
