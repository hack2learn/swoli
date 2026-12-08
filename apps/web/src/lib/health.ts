import {
  databaseConfigured,
  type AddictionSlug,
  getHealthTopic,
  listHealthTopics,
  type HealthTopic,
} from "@swoli/db";
import {
  findHealthTopic,
  healthTopicsFor,
  type HealthTopicSpec,
} from "@swoli/resources";
import type { Locale } from "../i18n/locales.ts";

const TTL_MS = 10 * 60 * 1000;
const cache = new Map<string, { at: number; rows: HealthTopic[] }>();

/** Languages MedlinePlus provides; anything else shows English. */
export function healthLanguage(locale: Locale): "en" | "es" {
  return locale === "es" ? "es" : "en";
}

async function loadAll(language: string): Promise<HealthTopic[]> {
  const hit = cache.get(language);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.rows;
  if (!databaseConfigured()) return [];
  try {
    const rows = await listHealthTopics(language);
    cache.set(language, { at: Date.now(), rows });
    return rows;
  } catch (error) {
    console.error("Could not load health topics", error);
    return hit?.rows ?? [];
  }
}

export interface HealthEntry {
  spec: HealthTopicSpec;
  topic: HealthTopic;
}

/** The stored health topics that belong to a site topic (all of them when none is chosen), in order. */
export async function healthEntries(
  locale: Locale,
  addiction: AddictionSlug | null,
): Promise<HealthEntry[]> {
  const stored = new Map(
    (await loadAll(healthLanguage(locale))).map((t) => [t.slug, t]),
  );
  return healthTopicsFor(addiction)
    .map((spec) => ({ spec, topic: stored.get(spec.slug) }))
    .filter((e): e is HealthEntry => e.topic !== undefined);
}

export async function healthEntry(
  locale: Locale,
  slug: string,
): Promise<HealthTopic | null> {
  if (!findHealthTopic(slug) || !databaseConfigured()) return null;
  try {
    return await getHealthTopic(slug, healthLanguage(locale));
  } catch (error) {
    console.error("Could not load a health topic", error);
    return null;
  }
}
