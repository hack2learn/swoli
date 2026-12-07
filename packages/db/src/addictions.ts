// Single source of truth for the addiction filter. The migration function seeds the
// `addictions` table from this list, and local development uses it directly when no database is configured.
export const ADDICTIONS = [
  { slug: "alcohol", name: "Alcohol", sortOrder: 10 },
  { slug: "narcotics", name: "Drugs & narcotics", sortOrder: 20 },
  { slug: "cannabis", name: "Cannabis", sortOrder: 30 },
  { slug: "gambling", name: "Gambling", sortOrder: 40 },
  { slug: "nicotine", name: "Nicotine & tobacco", sortOrder: 50 },
  { slug: "food", name: "Food & eating", sortOrder: 60 },
  { slug: "sex-and-love", name: "Sex & love", sortOrder: 70 },
  { slug: "codependency", name: "Codependency", sortOrder: 80 },
  { slug: "internet-gaming", name: "Internet & gaming", sortOrder: 90 },
] as const;

export type Addiction = { slug: string; name: string; sortOrder: number };
export type AddictionSlug = (typeof ADDICTIONS)[number]["slug"];

export function isAddictionSlug(value: unknown): value is AddictionSlug {
  return typeof value === "string" && ADDICTIONS.some((a) => a.slug === value);
}
