import { getDb, schema } from "@swoli/db";
import { and, count, eq, gte, sql } from "drizzle-orm";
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

/** How many listings of a source were stored since a run began (across every invocation of that run). */
export async function countSeenSince(
  source: string,
  since: Date,
): Promise<number> {
  const [row] = await getDb()
    .select({ n: count() })
    .from(schema.meetings)
    .where(
      and(
        eq(schema.meetings.source, source),
        gte(schema.meetings.lastSeenAt, since),
      ),
    );
  return Number(row?.n ?? 0);
}

const DELETE_BATCH = 5000;

/**
 * Removes meetings of one source that were not in the latest successful fetch. Deleting in batches keeps each
 * statement short, so a large clean-up does not hold up the rest of the database.
 */
export async function removeStale(
  source: string,
  runStart: Date,
): Promise<number> {
  const db = getDb();
  let removed = 0;
  for (;;) {
    const result = await db.execute(sql`
      delete from meetings
      where id in (
        select id from meetings
        where source = ${source} and last_seen_at < ${runStart.toISOString()}::timestamptz
        limit ${DELETE_BATCH}
      )
    `);
    const n = result.rowCount ?? 0;
    removed += n;
    if (n < DELETE_BATCH) return removed;
  }
}

export interface HealthTopicRow {
  slug: string;
  language: string;
  medlineId: number;
  title: string;
  alsoCalled: string[];
  summaryHtml: string;
  sourceUrl: string;
  /** The date of the MedlinePlus file (YYYY-MM-DD). */
  sourceDate: string;
}

/** Adds new health topics and updates existing ones. Nothing is ever deleted, so a bad run cannot empty the page. */
export async function upsertHealthTopics(
  rows: HealthTopicRow[],
): Promise<void> {
  if (rows.length === 0) return;
  const t = schema.healthTopics;
  await getDb()
    .insert(t)
    .values(rows.map((r) => ({ ...r, fetchedAt: sql`now()` })))
    .onConflictDoUpdate({
      target: [t.slug, t.language],
      set: {
        medlineId: sql`excluded.medline_id`,
        title: sql`excluded.title`,
        alsoCalled: sql`excluded.also_called`,
        summaryHtml: sql`excluded.summary_html`,
        sourceUrl: sql`excluded.source_url`,
        sourceDate: sql`excluded.source_date`,
        fetchedAt: sql`now()`,
      },
    });
}
