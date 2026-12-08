import {
  databaseConfigured,
  listMeetingLanguages,
  type LanguageOption,
} from "@swoli/db";

const TTL_MS = 10 * 60 * 1000;
let cache: { at: number; rows: LanguageOption[] } | undefined;

/** Languages that have meetings, for the language filter. Cached for a few minutes. */
export async function getMeetingLanguages(): Promise<LanguageOption[]> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.rows;
  if (!databaseConfigured()) return [];

  try {
    const rows = await listMeetingLanguages();
    cache = { at: Date.now(), rows };
    return rows;
  } catch (error) {
    console.error(
      "Could not load languages",
      error instanceof Error ? error.name : "unknown",
    );
    return cache?.rows ?? [];
  }
}
