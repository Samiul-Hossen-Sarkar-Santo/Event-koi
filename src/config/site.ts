/**
 * Public site configuration. Safe to import from client and server code.
 * Values that differ per deployment come from environment variables at build/run time
 * on the server and are passed to client components as props where needed.
 */
export const siteConfig = {
  name: "Event Koi?!",
  shortName: "Event Koi",
  tagline: "One place. All events. No stress.",
  description:
    "Discover hackathons, programming contests, business competitions, quizzes, olympiads, science fairs and more across Bangladesh, all in one place.",
  /** Bengali meaning of the name, used on the About page. */
  nameMeaning: "“Where’s the event?!” in Bangla",
  locale: "en_BD",
  timeZone: "Asia/Dhaka",
  /** Version of the legal documents. Bump when Terms or Privacy Policy change materially. */
  legalVersion: "2026-10-31",
  legalEffectiveDate: "31 October 2026",
  /** The person behind Event Koi. Shown in the footer and on the About page. Leave a link empty to hide it. */
  creator: {
    name: "Samiul Hossen Sarkar Santo",
    shortName: "Santo",
    role: "M.Sc. student in Information and Communication Engineering at Bangladesh University of Professionals (BUP)",
    portfolio: "https://samiul-hossen-sarkar-santo.web.app/",
    links: {
      github: "",
      linkedin: "",
      facebook: "",
      email: "",
    },
  },
} as const;

export type SiteConfig = typeof siteConfig;
