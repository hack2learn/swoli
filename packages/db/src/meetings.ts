import { sql, type SQL } from "drizzle-orm";
import { getDb } from "./client.ts";

export const VENUES = ["in_person", "online", "hybrid"] as const;
export type Venue = (typeof VENUES)[number];

/**
 * Normalised meeting types the interface can filter on. Each source uses its own local letters, so the
 * importer maps the sources' standard type codes onto this list.
 */
export const MEETING_FORMATS = [
  "open",
  "closed",
  "women",
  "men",
  "lgbtq",
  "young_people",
  "beginners",
  "children_welcome",
  "speaker",
  "discussion",
  "step_study",
  "topic",
  "literature",
  "traditions",
  "meditation",
  "candlelight",
  "wheelchair",
  "non_smoking",
] as const;
export type MeetingFormat = (typeof MEETING_FORMATS)[number];

export interface MeetingSearch {
  /** Search around a point (degrees). Pair with radiusKm. */
  lat?: number;
  lng?: number;
  radiusKm?: number;
  /** Or search inside a box: west, south, east, north. */
  bbox?: [number, number, number, number];
  /** 0 = Sunday ... 6 = Saturday, in the meeting's own time zone. */
  days?: number[];
  /** Local start time range, "HH:MM". */
  fromTime?: string;
  toTime?: string;
  venues?: Venue[];
  formats?: MeetingFormat[];
  /** Addiction topic slug, or null/undefined for all topics. */
  addiction?: string | null;
  limit?: number;
}

export interface MeetingSummary {
  id: number;
  name: string;
  weekday: number;
  startTime: string;
  durationMinutes: number | null;
  timezone: string | null;
  venue: Venue;
  locationName: string | null;
  address: string | null;
  city: string | null;
  region: string | null;
  country: string | null;
  latitude: number | null;
  longitude: number | null;
  formats: string[];
  distanceKm: number | null;
}

export interface MeetingDetail extends MeetingSummary {
  fellowship: string;
  fellowshipName: string;
  postalCode: string | null;
  onlineUrl: string | null;
  onlinePhone: string | null;
  language: string | null;
  notes: string | null;
  sourceUrl: string | null;
  lastSeenAt: string;
}

const SUMMARY_COLUMNS = sql`
  m.id, m.name, m.weekday, m.start_time, m.duration_minutes, m.timezone, m.venue,
  m.location_name, m.address, m.city, m.region, m.country, m.latitude, m.longitude, m.formats`;

type Row = Record<string, unknown>;

/** A real Postgres array (a bound list would be expanded into separate parameters). */
function pgArray(
  values: readonly (string | number)[],
  type: "text" | "smallint",
): SQL {
  return sql`ARRAY[${sql.join(
    values.map((v) => sql`${v}`),
    sql`, `,
  )}]::${sql.raw(type)}[]`;
}

function hhmm(value: unknown): string {
  return String(value).slice(0, 5);
}

function toSummary(row: Row): MeetingSummary {
  return {
    id: Number(row.id),
    name: String(row.name),
    weekday: Number(row.weekday),
    startTime: hhmm(row.start_time),
    durationMinutes:
      row.duration_minutes == null ? null : Number(row.duration_minutes),
    timezone: (row.timezone as string | null) ?? null,
    venue: row.venue as Venue,
    locationName: (row.location_name as string | null) ?? null,
    address: (row.address as string | null) ?? null,
    city: (row.city as string | null) ?? null,
    region: (row.region as string | null) ?? null,
    country: (row.country as string | null) ?? null,
    latitude: row.latitude == null ? null : Number(row.latitude),
    longitude: row.longitude == null ? null : Number(row.longitude),
    formats: (row.formats as string[]) ?? [],
    distanceKm:
      row.distance_m == null
        ? null
        : Math.round(Number(row.distance_m) / 100) / 10,
  };
}

/** Builds the search query. All values are bound parameters, never concatenated into the text. */
export function buildSearchSql(params: MeetingSearch): SQL {
  const limit = Math.min(Math.max(params.limit ?? 100, 1), 300);
  const hasPoint = params.lat != null && params.lng != null;
  const point = hasPoint
    ? sql`ST_SetSRID(ST_MakePoint(${params.lng}, ${params.lat}), 4326)::geography`
    : null;

  // "Online only" is not tied to a place, so it ignores the radius and box.
  const onlineOnly =
    params.venues?.length === 1 && params.venues[0] === "online";

  const where: SQL[] = [];
  if (!onlineOnly) {
    if (point && params.radiusKm) {
      where.push(
        sql`m.geo IS NOT NULL AND ST_DWithin(m.geo, ${point}, ${params.radiusKm * 1000})`,
      );
    } else if (params.bbox) {
      const [w, s, e, n] = params.bbox;
      where.push(
        sql`m.geo IS NOT NULL AND m.geo && ST_MakeEnvelope(${w}, ${s}, ${e}, ${n}, 4326)::geography`,
      );
    }
  }
  if (params.days?.length)
    where.push(sql`m.weekday = ANY(${pgArray(params.days, "smallint")})`);
  if (params.fromTime)
    where.push(sql`m.start_time >= ${params.fromTime}::time`);
  if (params.toTime) where.push(sql`m.start_time <= ${params.toTime}::time`);
  if (params.venues?.length)
    where.push(sql`m.venue = ANY(${pgArray(params.venues, "text")})`);
  if (params.formats?.length)
    where.push(sql`m.formats @> ${pgArray(params.formats, "text")}`);
  if (params.addiction) {
    where.push(
      sql`EXISTS (SELECT 1 FROM fellowships f WHERE f.slug = m.fellowship AND ${params.addiction} = ANY(f.addictions))`,
    );
  }

  const whereSql = where.length
    ? sql`WHERE ${sql.join(where, sql` AND `)}`
    : sql``;
  const distance =
    point && !onlineOnly
      ? sql`, ST_Distance(m.geo, ${point}) AS distance_m`
      : sql``;
  const order =
    point && !onlineOnly
      ? sql`ORDER BY m.geo <-> ${point}, m.weekday, m.start_time`
      : sql`ORDER BY m.weekday, m.start_time, m.name`;

  return sql`SELECT ${SUMMARY_COLUMNS}${distance} FROM meetings m ${whereSql} ${order} LIMIT ${limit}`;
}

/** Finds meetings by place and filters. */
export async function searchMeetings(
  params: MeetingSearch,
): Promise<MeetingSummary[]> {
  const result = await getDb().execute(buildSearchSql(params));
  return (result.rows as Row[]).map(toSummary);
}

export async function getMeeting(id: number): Promise<MeetingDetail | null> {
  const result = await getDb().execute(
    sql`SELECT ${SUMMARY_COLUMNS}, m.fellowship, f.name AS fellowship_name, m.postal_code, m.online_url,
               m.online_phone, m.language, m.notes, m.source_url, m.last_seen_at
        FROM meetings m JOIN fellowships f ON f.slug = m.fellowship
        WHERE m.id = ${id}`,
  );
  const row = (result.rows as Row[])[0];
  if (!row) return null;

  return {
    ...toSummary(row),
    fellowship: String(row.fellowship),
    fellowshipName: String(row.fellowship_name),
    postalCode: (row.postal_code as string | null) ?? null,
    onlineUrl: (row.online_url as string | null) ?? null,
    onlinePhone: (row.online_phone as string | null) ?? null,
    language: (row.language as string | null) ?? null,
    notes: (row.notes as string | null) ?? null,
    sourceUrl: (row.source_url as string | null) ?? null,
    lastSeenAt: new Date(row.last_seen_at as string).toISOString(),
  };
}

/**
 * What is safe to write to logs about a failed query. Database errors normally carry the full query
 * and its parameters, which can include where someone searched, so only the error type and code are kept.
 */
export function describeDbError(error: unknown): string {
  const code =
    (error as { cause?: { code?: string }; code?: string } | null)?.cause
      ?.code ?? (error as { code?: string } | null)?.code;
  const name = error instanceof Error ? error.name : "UnknownError";
  return code ? `${name} (${code})` : name;
}
