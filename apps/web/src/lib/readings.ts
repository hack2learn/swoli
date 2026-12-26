import {
  type AddictionSlug,
  databaseConfigured,
  describeDbError,
  getDailyReading,
} from "@swoli/db";
import { dailyReadingDay, localDate } from "@swoli/resources";
import { TtlCache } from "./cache.ts";

export interface Reading {
  quote: string;
  reflection: string;
}

export interface DailyReading extends Reading {
  /** The calendar date of the reading in the user's timezone, YYYY-MM-DD. */
  date: string;
}

// Today's reading is the same for everyone in a set and language, so one lookup per key and day serves every request.
const readingCache = new TtlCache<Reading | null>(10 * 60_000, 64);

/**
 * Today's reading for a topic in a language, or General when the topic has no row for today.
 * A non-English language with no row falls back to the English row before General.
 * Null when the database is off or the lookup fails.
 */
export async function dailyReading(
  set: AddictionSlug | "general",
  now = new Date(),
  language = "en",
  timeZone = "UTC",
): Promise<DailyReading | null> {
  if (!databaseConfigured()) return null;
  const day = dailyReadingDay(now, timeZone);
  try {
    const found = await readingCache.getOrLoad(
      `${set}:${language}:${day}`,
      async () => {
        const row =
          (await getDailyReading(set, language, day)) ??
          (language === "en" ? null : await getDailyReading(set, "en", day)) ??
          (set === "general"
            ? null
            : await getDailyReading("general", language, day)) ??
          (set === "general" || language === "en"
            ? null
            : await getDailyReading("general", "en", day));
        return row ? { quote: row.quote, reflection: row.reflection } : null;
      },
    );
    return found && { ...found, date: localDate(now, timeZone) };
  } catch (error) {
    console.error("Daily reading lookup failed", describeDbError(error));
    return null;
  }
}
