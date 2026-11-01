/**
 * Flat poster colours for events without a cover image. Every category gets one field from the
 * koi pond palette (with its own ink), chosen by slug so new categories get one too.
 */
export type PosterTone = { bg: string; ink: string; mark: "tile" | "plain" | "mono" };

const TONES: Record<string, PosterTone> = {
  koi: { bg: "#f04e2e", ink: "#0e1a16", mark: "mono" },
  pond: { bg: "#0f3b31", ink: "#ffffff", mark: "tile" },
  gold: { bg: "#ffc83d", ink: "#0e1a16", mark: "plain" },
  ink: { bg: "#0e1a16", ink: "#ffffff", mark: "tile" },
  lotus: { bg: "#f6a6b8", ink: "#0e1a16", mark: "plain" },
  lagoon: { bg: "#8fd0c6", ink: "#0e1a16", mark: "plain" },
};

const BY_CATEGORY: Record<string, keyof typeof TONES> = {
  hackathon: "ink",
  "programming-contest": "pond",
  "business-competition": "gold",
  quiz: "koi",
  olympiad: "lagoon",
  "science-fair": "lotus",
  debate: "koi",
  robotics: "ink",
  workshop: "lagoon",
  seminar: "pond",
  career: "gold",
  cultural: "lotus",
  sports: "koi",
  esports: "ink",
  "art-photography": "lotus",
  other: "pond",
};

export function posterTone(slug?: string): PosterTone {
  if (slug && BY_CATEGORY[slug]) return TONES[BY_CATEGORY[slug]];
  const keys = Object.keys(TONES);
  let h = 0;
  for (const ch of slug ?? "") h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return TONES[keys[h % keys.length]];
}
