/**
 * Photographs and footage used around the site, all openly licensed from Wikimedia Commons.
 * They show the world Event Koi lives in (real student contests in Bangladesh, and koi),
 * never a specific event listed on the site. Credits are shown on the About page (#credits).
 * Files live in /public/images; cropped/compressed copies of the originals.
 */
export type MediaCredit = { key: string; title: string; creator: string; license: string; licenseUrl: string; page: string; alt: string };

export const MEDIA = {
  koiLoop: {
    key: "koiLoop",
    title: "Koi in a pond in Japan, autumn",
    creator: "Nesnad",
    license: "CC BY-SA 3.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0",
    page: "https://commons.wikimedia.org/wiki/File:Koiinapond-swimming-fall-2011.ogv",
    alt: "Koi swimming in a pond under floating maple leaves",
  },
  icpc: {
    key: "icpc",
    title: "ICPC Dhaka Regional 2024 at Daffodil International University",
    creator: "Daffodil International University",
    license: "CC0",
    licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/deed.en",
    page: "https://commons.wikimedia.org/wiki/File:ICPC_Dhaka_Regional_2024_-_DIU.jpg",
    alt: "Rows of contest desks at the ICPC Dhaka Regional 2024, with the stage screen at the back",
  },
  mathOlympiad: {
    key: "mathOlympiad",
    title: "National Math Olympiad 2013, St. Joseph Higher Secondary School",
    creator: "Baizid Bhuiyan Juwel",
    license: "CC BY-SA 3.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0",
    page: "https://commons.wikimedia.org/wiki/File:National_Math_Olympiad_2013_St._Joshep_Higher_Secendary_School.JPG",
    alt: "A crowd of students in red olympiad T-shirts under a tent",
  },
  rubik: {
    key: "rubik",
    title: "Rubik's Cube competition at the Dhaka regional math olympiad 2018",
    creator: "Nurunnaby Chowdhury (Hasive)",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    page: "https://commons.wikimedia.org/wiki/File:Participants_of_Rubik_Cube_competition_at_Dhaka_regional_math_Olympiad_2018.jpg",
    alt: "Students solving Rubik's Cubes on stage at a math olympiad",
  },
  koiFeeding: {
    key: "koiFeeding",
    title: "Koi feeding, National Arboretum",
    creator: "Arden",
    license: "CC BY 2.0",
    licenseUrl: "https://creativecommons.org/licenses/by/2.0",
    page: "https://commons.wikimedia.org/wiki/File:Koi_feeding,_National_Arboretum.jpg",
    alt: "A crowd of orange and white koi rushing to the surface",
  },
  koiKohaku: {
    key: "koiKohaku",
    title: "Ojiya Nishikigoi no Sato (3)",
    creator: "Asturio Cantabrio",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    page: "https://commons.wikimedia.org/wiki/File:Ojiya_Nishikigoi_no_Sato_ac_(3).jpg",
    alt: "Red and white koi swimming in dark water",
  },
} satisfies Record<string, MediaCredit>;

export const MEDIA_CREDITS: MediaCredit[] = Object.values(MEDIA);
