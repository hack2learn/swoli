import type { AddictionSlug } from "@swoli/db";

/**
 * The MedlinePlus health topics we show, and which site topics they belong to. MedlinePlus is run by the US
 * National Library of Medicine; its topic summaries are public domain and must be credited ("Courtesy of
 * MedlinePlus from the National Library of Medicine"). The importer reads these topics from MedlinePlus's
 * daily XML file by id. Each topic has an English id and the id of its Spanish twin; the importer checks
 * that the pair still matches before storing anything.
 *
 * To add a topic: find it in the file at https://medlineplus.gov/xml.html (the `id` of the English topic
 * and of its `language-mapped-topic`), add it here, and run the importer.
 */
export interface HealthTopicSpec {
  /** Used in the address: /resources/health/<slug>. */
  slug: string;
  ids: { en: number; es: number };
  /** The site topics it appears under, or "all". */
  topics: AddictionSlug[] | "all";
  /** Sorts within a topic; lower comes first. */
  order: number;
}

const ALCOHOL: AddictionSlug[] = ["alcohol"];
const DRUGS: AddictionSlug[] = ["narcotics", "cannabis"];
const SUBSTANCES: AddictionSlug[] = [
  "alcohol",
  "narcotics",
  "cannabis",
  "nicotine",
];

export const HEALTH_TOPICS: readonly HealthTopicSpec[] = [
  // Alcohol
  {
    slug: "alcohol-use-disorder",
    ids: { en: 120, es: 1733 },
    topics: ALCOHOL,
    order: 10,
  },
  {
    slug: "alcohol-use-disorder-treatment",
    ids: { en: 6621, es: 6622 },
    topics: ALCOHOL,
    order: 11,
  },
  { slug: "alcohol", ids: { en: 1558, es: 1732 }, topics: ALCOHOL, order: 12 },
  {
    slug: "fetal-alcohol-spectrum-disorders",
    ids: { en: 1300, es: 1901 },
    topics: ALCOHOL,
    order: 13,
  },

  // Drugs
  {
    slug: "drug-use-and-addiction",
    ids: { en: 30, es: 1869 },
    topics: DRUGS,
    order: 20,
  },
  {
    slug: "opioids-and-opioid-use-disorder",
    ids: { en: 6431, es: 6432 },
    topics: ["narcotics"],
    order: 21,
  },
  {
    slug: "opioid-use-disorder-treatment",
    ids: { en: 7129, es: 7130 },
    topics: ["narcotics"],
    order: 22,
  },
  {
    slug: "opioid-overdose",
    ids: { en: 7109, es: 7110 },
    topics: ["narcotics"],
    order: 23,
  },
  {
    slug: "prescription-drug-misuse",
    ids: { en: 1706, es: 2278 },
    topics: ["narcotics"],
    order: 24,
  },
  {
    slug: "heroin",
    ids: { en: 285, es: 1953 },
    topics: ["narcotics"],
    order: 25,
  },
  {
    slug: "cocaine",
    ids: { en: 193, es: 1829 },
    topics: ["narcotics"],
    order: 26,
  },
  {
    slug: "methamphetamine",
    ids: { en: 134, es: 1737 },
    topics: ["narcotics"],
    order: 27,
  },
  {
    slug: "club-drugs",
    ids: { en: 1490, es: 1828 },
    topics: ["narcotics"],
    order: 28,
  },
  {
    slug: "inhalants",
    ids: { en: 4157, es: 4158 },
    topics: ["narcotics"],
    order: 29,
  },

  // Cannabis
  {
    slug: "cannabis",
    ids: { en: 317, es: 2024 },
    topics: ["cannabis"],
    order: 30,
  },

  // Nicotine
  {
    slug: "quitting-smoking",
    ids: { en: 1359, es: 2158 },
    topics: ["nicotine"],
    order: 40,
  },
  {
    slug: "smoking",
    ids: { en: 108, es: 2156 },
    topics: ["nicotine"],
    order: 41,
  },
  {
    slug: "smokeless-tobacco",
    ids: { en: 1474, es: 2155 },
    topics: ["nicotine"],
    order: 42,
  },

  // Gambling, food
  {
    slug: "compulsive-gambling",
    ids: { en: 4308, es: 4309 },
    topics: ["gambling"],
    order: 50,
  },
  {
    slug: "eating-disorders",
    ids: { en: 237, es: 1877 },
    topics: ["food"],
    order: 60,
  },

  // About substances in general
  {
    slug: "drugs-and-young-people",
    ids: { en: 4959, es: 4960 },
    topics: SUBSTANCES,
    order: 70,
  },
  {
    slug: "pregnancy-and-substance-use",
    ids: { en: 1385, es: 2104 },
    topics: SUBSTANCES,
    order: 71,
  },

  // Wellbeing in recovery, for every topic
  {
    slug: "how-to-improve-mental-health",
    ids: { en: 7407, es: 7408 },
    topics: "all",
    order: 90,
  },
  { slug: "stress", ids: { en: 422, es: 2175 }, topics: "all", order: 91 },
  {
    slug: "healthy-sleep",
    ids: { en: 6469, es: 6470 },
    topics: "all",
    order: 92,
  },
  { slug: "depression", ids: { en: 113, es: 1848 }, topics: "all", order: 93 },
  { slug: "anxiety", ids: { en: 144, es: 1752 }, topics: "all", order: 94 },
  {
    slug: "panic-disorder",
    ids: { en: 601, es: 2076 },
    topics: "all",
    order: 95,
  },
  {
    slug: "post-traumatic-stress-disorder",
    ids: { en: 367, es: 2099 },
    topics: "all",
    order: 96,
  },
  { slug: "bereavement", ids: { en: 159, es: 1770 }, topics: "all", order: 97 },
  {
    slug: "benefits-of-exercise",
    ids: { en: 6601, es: 6602 },
    topics: "all",
    order: 98,
  },
];

export function findHealthTopic(slug: string): HealthTopicSpec | undefined {
  return HEALTH_TOPICS.find((t) => t.slug === slug);
}

/** The topics for a site topic, or all of them when no topic is chosen. */
export function healthTopicsFor(
  topic: AddictionSlug | null,
): HealthTopicSpec[] {
  return HEALTH_TOPICS.filter(
    (t) => !topic || t.topics === "all" || t.topics.includes(topic),
  ).sort((a, b) => a.order - b.order);
}
