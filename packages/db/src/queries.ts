import { and, asc, eq } from "drizzle-orm";
import type { Addiction } from "./addictions.ts";
import { getDb } from "./client.ts";
import { addictions, dailyReadings } from "./schema.ts";

export async function listAddictions(): Promise<Addiction[]> {
  return getDb().select().from(addictions).orderBy(asc(addictions.sortOrder));
}

export async function getDailyReading(
  set: string,
  language: string,
  day: number,
) {
  const [row] = await getDb()
    .select({
      theme: dailyReadings.theme,
      angle: dailyReadings.angle,
      quote: dailyReadings.quote,
      reflection: dailyReadings.reflection,
    })
    .from(dailyReadings)
    .where(
      and(
        eq(dailyReadings.set, set),
        eq(dailyReadings.language, language),
        eq(dailyReadings.day, day),
      ),
    )
    .limit(1);
  return row;
}
