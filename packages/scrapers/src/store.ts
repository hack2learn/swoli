import { getDb, schema } from "@swoli/db";
import { and, count, eq, lt, sql } from "drizzle-orm";
import type { NormalizedMeeting } from "./normalize.ts";

const BATCH = 400;

/** Inserts new meetings and updates existing ones, refreshing `last_seen_at`. */
export async function upsertMeetings(rows: NormalizedMeeting[]): Promise<void> {
  const db = getDb();
  const m = schema.meetings;

  for (let i = 0; i < rows.length; i += BATCH) {
    const chunk = rows.slice(i, i + BATCH).map((r) => ({
      ...r,
      geo:
        r.latitude != null && r.longitude != null
          ? sql`ST_SetSRID(ST_MakePoint(${r.longitude}, ${r.latitude}), 4326)::geography`
          : null,
      lastSeenAt: sql`now()`,
    }));

    await db
      .insert(m)
      .values(chunk)
      .onConflictDoUpdate({
        target: [m.source, m.sourceId],
        set: {
          fellowship: sql`excluded.fellowship`,
          name: sql`excluded.name`,
          weekday: sql`excluded.weekday`,
          startTime: sql`excluded.start_time`,
          durationMinutes: sql`excluded.duration_minutes`,
          timezone: sql`excluded.timezone`,
          venue: sql`excluded.venue`,
          locationName: sql`excluded.location_name`,
          address: sql`excluded.address`,
          city: sql`excluded.city`,
          region: sql`excluded.region`,
          postalCode: sql`excluded.postal_code`,
          country: sql`excluded.country`,
          latitude: sql`excluded.latitude`,
          longitude: sql`excluded.longitude`,
          geo: sql`excluded.geo`,
          onlineUrl: sql`excluded.online_url`,
          onlinePhone: sql`excluded.online_phone`,
          formats: sql`excluded.formats`,
          sourceFormats: sql`excluded.source_formats`,
          languages: sql`excluded.languages`,
          notes: sql`excluded.notes`,
          sourceUrl: sql`excluded.source_url`,
          sourceName: sql`excluded.source_name`,
          approximate: sql`excluded.approximate`,
          lastSeenAt: sql`now()`,
        },
      });
  }
}

export async function countBySource(source: string): Promise<number> {
  const [row] = await getDb()
    .select({ n: count() })
    .from(schema.meetings)
    .where(eq(schema.meetings.source, source));
  return Number(row?.n ?? 0);
}

/** Removes meetings of one source that were not in the latest successful fetch. */
export async function removeStale(
  source: string,
  runStart: Date,
): Promise<number> {
  const m = schema.meetings;
  const removed = await getDb()
    .delete(m)
    .where(and(eq(m.source, source), lt(m.lastSeenAt, runStart)))
    .returning({ id: m.id });
  return removed.length;
}
