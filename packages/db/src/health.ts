import { and, eq } from "drizzle-orm";
import { getDb } from "./client.ts";
import { healthTopics } from "./schema.ts";

export interface HealthTopic {
  slug: string;
  language: string;
  title: string;
  alsoCalled: string[];
  /** Cleaned HTML. */
  summaryHtml: string;
  sourceUrl: string;
  /** The date of the MedlinePlus file it came from (YYYY-MM-DD). */
  sourceDate: string;
  fetchedAt: Date;
}

const columns = {
  slug: healthTopics.slug,
  language: healthTopics.language,
  title: healthTopics.title,
  alsoCalled: healthTopics.alsoCalled,
  summaryHtml: healthTopics.summaryHtml,
  sourceUrl: healthTopics.sourceUrl,
  sourceDate: healthTopics.sourceDate,
  fetchedAt: healthTopics.fetchedAt,
};

/** Every stored health topic in one language. */
export async function listHealthTopics(
  language: string,
): Promise<HealthTopic[]> {
  return getDb()
    .select(columns)
    .from(healthTopics)
    .where(eq(healthTopics.language, language));
}

export async function getHealthTopic(
  slug: string,
  language: string,
): Promise<HealthTopic | null> {
  const [row] = await getDb()
    .select(columns)
    .from(healthTopics)
    .where(
      and(eq(healthTopics.slug, slug), eq(healthTopics.language, language)),
    )
    .limit(1);
  return row ?? null;
}
