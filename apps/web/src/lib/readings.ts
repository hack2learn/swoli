import {
  databaseConfigured,
  describeDbError,
  getDailyReading,
} from "@swoli/db";
import { dailyReadingDay } from "@swoli/resources";
import { TtlCache } from "./cache.ts";

export interface GeneralReading {
  quote: string;
  reflection: string;
}

// Today's reading is the same for everyone, so one lookup per day serves every request.
const readingCache = new TtlCache<GeneralReading | null>(10 * 60_000, 4);

/** Today's General reading, or null when the database is off or the lookup fails. */
export async function generalReading(
  now = new Date(),
): Promise<GeneralReading | null> {
  if (!databaseConfigured()) return null;
  const day = dailyReadingDay(now);
  try {
    return await readingCache.getOrLoad(`general:${day}`, async () => {
      const row = await getDailyReading("general", day);
      return row ? { quote: row.quote, reflection: row.reflection } : null;
    });
  } catch (error) {
    console.error("Daily reading lookup failed", describeDbError(error));
    return null;
  }
}
