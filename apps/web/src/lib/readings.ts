import {
  type AddictionSlug,
  databaseConfigured,
  describeDbError,
  getDailyReading,
} from "@swoli/db";
import { dailyReadingDay } from "@swoli/resources";
import { TtlCache } from "./cache.ts";

export interface DailyReading {
  quote: string;
  reflection: string;
}

// Today's reading is the same for everyone in a set, so one lookup per set and day serves every request.
const readingCache = new TtlCache<DailyReading | null>(10 * 60_000, 64);

/**
 * Today's reading for a topic, or General when the topic has no row for today.
 * Null when the database is off or the lookup fails.
 */
export async function dailyReading(
  set: AddictionSlug | "general",
  now = new Date(),
): Promise<DailyReading | null> {
  if (!databaseConfigured()) return null;
  const day = dailyReadingDay(now);
  try {
    return await readingCache.getOrLoad(`${set}:${day}`, async () => {
      const row =
        (await getDailyReading(set, day)) ??
        (set === "general" ? null : await getDailyReading("general", day));
      return row ? { quote: row.quote, reflection: row.reflection } : null;
    });
  } catch (error) {
    console.error("Daily reading lookup failed", describeDbError(error));
    return null;
  }
}
