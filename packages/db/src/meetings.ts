import { sql, type SQL } from "drizzle-orm";
import { getDb } from "./client.ts";

export const VENUES = ["in_person", "online", "hybrid"] as const;
export type Venue = (typeof VENUES)[number];

/** Who a fellowship's meetings are for. */
export const AUDIENCES = ["recovery", "family"] as const;
export type MeetingAudience = (typeof AUDIENCES)[number];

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
  "youth",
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
  "secular",
  "secular_friendly",
  "lgbtq_friendly",
  "lgbtq_likely",
  "seniors",
  "bipoc",
  "professionals",
  "dual_diagnosis",
  "wheelchair",
  "non_smoking",
  "fragrance_free",
  "deaf",
  "blind",
  "outdoor",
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
  /** Meetings for people in recovery, or for their friends and family. */
  audience?: MeetingAudience;
  /** Only meetings held in one of these languages (ISO codes). */
  languages?: string[];
  /** With `languages`: also keep meetings that do not say which language they are in. */
  includeUnknownLanguage?: boolean;
  /** Put meetings in these languages first (most preferred first), then meetings with no language listed, then the rest. */
  preferLanguages?: string[];
  /** Order by the next occurrence from this moment (0 = Sunday, "HH:MM"); meetings already started today go last. */
  now?: { weekday: number; time: string };
  /** A signed-in user: their favorite meetings come first. */
  userId?: number;
  /** Addiction topic slug, or null/undefined for all topics. */
  addiction?: string | null;
  /** Only meetings whose name contains this text (any case). */
  name?: string;
  /** How many to return (1-100) and how many to skip, for paging. */
  limit?: number;
  offset?: number;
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
  postalCode: string | null;
  city: string | null;
  region: string | null;
  country: string | null;
  latitude: number | null;
  longitude: number | null;
  /** True when the point is only roughly right, so it is not used for directions. */
  approximate: boolean;
  formats: string[];
  distanceKm: number | null;
  fellowship: string;
  fellowshipName: string;
  audience: MeetingAudience;
  /** Addiction topic slugs this fellowship covers. */
  addictions: string[];
  onlineUrl: string | null;
  onlinePhone: string | null;
  notes: string | null;
  /** Languages spoken at the meeting, as ISO codes ("es", "de"); empty when unknown. */
  languages: string[];
  /** True when the signed-in user hearted it; false for everyone else. */
  isFavorite: boolean;
  /** Up votes minus down votes, from everyone. */
  votes: number;
  /** This visitor's own vote: 1, -1, or 0 for none (0 when signed out). */
  myVote: number;
  /** The original list this meeting came from, and where to find it. */
  sourceName: string | null;
  sourceUrl: string | null;
  /** How the listing reached us, for credit: "bmlt" or "reachout". */
  via: string;
}

export interface MeetingPage {
  meetings: MeetingSummary[];
  /** How many meetings match in all, across every page. */
  total: number;
}

/** What the map needs for each point. */
export interface MeetingPoint {
  id: number;
  name: string;
  weekday: number;
  startTime: string;
  latitude: number;
  longitude: number;
}

export interface MeetingDetail extends MeetingSummary {
  lastSeenAt: string;
}

const COLUMNS = sql`
  m.id, m.name, m.weekday, m.start_time, m.duration_minutes, m.timezone, m.venue,
  m.location_name, m.address, m.postal_code, m.city, m.region, m.country, m.latitude, m.longitude,
  m.approximate, m.formats, m.fellowship, f.name AS fellowship_name, f.audience, f.addictions,
  m.online_url, m.online_phone, m.notes, m.source, m.source_name, m.source_url, m.languages, m.last_seen_at`;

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

const str = (value: unknown): string | null =>
  value == null ? null : String(value);

function toSummary(row: Row): MeetingSummary {
  return {
    id: Number(row.id),
    name: String(row.name),
    weekday: Number(row.weekday),
    startTime: hhmm(row.start_time),
    durationMinutes:
      row.duration_minutes == null ? null : Number(row.duration_minutes),
    timezone: str(row.timezone),
    venue: row.venue as Venue,
    locationName: str(row.location_name),
    address: str(row.address),
    postalCode: str(row.postal_code),
    city: str(row.city),
    region: str(row.region),
    country: str(row.country),
    latitude: row.latitude == null ? null : Number(row.latitude),
    longitude: row.longitude == null ? null : Number(row.longitude),
    approximate: Boolean(row.approximate),
    formats: (row.formats as string[]) ?? [],
    distanceKm:
      row.distance_m == null
        ? null
        : Math.round(Number(row.distance_m) / 100) / 10,
    fellowship: String(row.fellowship),
    fellowshipName: String(row.fellowship_name),
    audience: row.audience as MeetingAudience,
    addictions: (row.addictions as string[]) ?? [],
    onlineUrl: str(row.online_url),
    onlinePhone: str(row.online_phone),
    notes: str(row.notes),
    languages: (row.languages as string[]) ?? [],
    isFavorite: row.is_favorite === true,
    votes: Number(row.votes ?? 0),
    myVote: Number(row.my_vote ?? 0),
    sourceName: str(row.source_name),
    sourceUrl: str(row.source_url),
    via: String(row.source ?? "").split(":")[0],
  };
}

/** The place and filters of a search, shared by the list and the map. */
function buildFilters(params: MeetingSearch) {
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
  if (params.audience) where.push(sql`f.audience = ${params.audience}`);
  if (params.languages?.length) {
    const wanted = sql`m.languages && ${pgArray(params.languages, "text")}`;
    where.push(
      params.includeUnknownLanguage
        ? sql`(${wanted} OR cardinality(m.languages) = 0)`
        : wanted,
    );
  }
  if (params.addiction)
    where.push(sql`${params.addiction} = ANY(f.addictions)`);
  if (params.name)
    where.push(
      sql`m.name ILIKE ${`%${params.name.replace(/[\\%_]/g, "\\$&")}%`}`,
    );

  const whereSql = where.length
    ? sql`WHERE ${sql.join(where, sql` AND `)}`
    : sql``;
  return { point: onlineOnly ? null : point, whereSql };
}

/** Builds the search query. All values are bound parameters, never concatenated into the text. */
export function buildSearchSql(params: MeetingSearch): SQL {
  const limit = Math.min(Math.max(params.limit ?? 25, 1), 100);
  const offset = Math.max(params.offset ?? 0, 0);
  const { point, whereSql } = buildFilters(params);

  const distance = point
    ? sql`, ST_Distance(m.geo, ${point}) AS distance_m`
    : sql``;
  const favoriteColumn = params.userId
    ? sql`, EXISTS (SELECT 1 FROM meeting_favorites mf WHERE mf.meeting_id = m.id AND mf.user_id = ${params.userId}) AS is_favorite`
    : sql``;
  const votes = sql`, (SELECT COALESCE(sum(v.value), 0) FROM meeting_votes v WHERE v.meeting_id = m.id) AS votes`;
  const myVote = params.userId
    ? sql`, (SELECT v.value FROM meeting_votes v WHERE v.meeting_id = m.id AND v.user_id = ${params.userId}) AS my_vote`
    : sql``;
  // Rank by the visitor's language preference (the first language listed is the one they prefer most),
  // then meetings that do not list a language, then everything else.
  const tier = params.preferLanguages?.length
    ? sql`COALESCE((SELECT min(p.i) FROM unnest(${pgArray(params.preferLanguages, "text")}) WITH ORDINALITY AS p(code, i) WHERE p.code = ANY(m.languages)), CASE WHEN cardinality(m.languages) = 0 THEN 1000 ELSE 2000 END), `
    : sql``;
  // Next occurrence, counted in each meeting's own time zone, so "now" is right wherever the meeting is.
  const local = sql`(now() AT TIME ZONE COALESCE(NULLIF(m.timezone, ''), 'UTC'))`;
  const next = params.now
    ? sql`((m.weekday - extract(dow FROM ${local})::int + 7) % 7 + CASE WHEN m.weekday = extract(dow FROM ${local})::int AND m.start_time < ${local}::time THEN 7 ELSE 0 END), m.start_time, `
    : sql``;
  const fav = params.userId
    ? sql`(EXISTS (SELECT 1 FROM meeting_favorites mf WHERE mf.meeting_id = m.id AND mf.user_id = ${params.userId})) DESC, `
    : sql``;
  const order = point
    ? sql`ORDER BY ${fav}${next}${tier}m.geo <-> ${point}, m.weekday, m.start_time, m.id`
    : sql`ORDER BY ${fav}${next}${tier}m.weekday, m.start_time, m.name, m.id`;

  return sql`SELECT ${COLUMNS}${distance}${favoriteColumn}${votes}${myVote}, count(*) OVER() AS total FROM meetings m JOIN fellowships f ON f.slug = m.fellowship ${whereSql} ${order} LIMIT ${limit} OFFSET ${offset}`;
}

/** The points for the map: every matching in-person meeting that has a position, nearest first. */
export function buildPointsSql(params: MeetingSearch, limit = 600): SQL {
  const { point, whereSql } = buildFilters({
    ...params,
    venues: params.venues,
  });
  const hasPosition = sql`m.geo IS NOT NULL AND m.venue <> 'online'`;
  const where = whereSql.queryChunks.length
    ? sql`${whereSql} AND ${hasPosition}`
    : sql`WHERE ${hasPosition}`;
  const order = point ? sql`ORDER BY m.geo <-> ${point}` : sql`ORDER BY m.id`;
  return sql`SELECT m.id, m.name, m.weekday, m.start_time, m.latitude, m.longitude FROM meetings m JOIN fellowships f ON f.slug = m.fellowship ${where} ${order} LIMIT ${Math.min(Math.max(limit, 1), 5000)}`;
}

/** Every matching in-person place for the world map: one row per position (about 10 m) with how many meetings meet there. */
export function buildPlacesSql(params: MeetingSearch): SQL {
  const { whereSql } = buildFilters(params);
  const hasPosition = sql`m.geo IS NOT NULL AND m.venue <> 'online'`;
  const where = whereSql.queryChunks.length
    ? sql`${whereSql} AND ${hasPosition}`
    : sql`WHERE ${hasPosition}`;
  return sql`SELECT round(m.longitude::numeric, 4) AS lng, round(m.latitude::numeric, 4) AS lat, count(*)::int AS n, min(m.id) AS id FROM meetings m JOIN fellowships f ON f.slug = m.fellowship ${where} GROUP BY 1, 2`;
}

/** Finds one page of meetings by place and filters, and how many match in all. */
export async function searchMeetings(
  params: MeetingSearch,
): Promise<MeetingPage> {
  const result = await getDb().execute(buildSearchSql(params));
  const rows = result.rows as Row[];
  return {
    meetings: rows.map(toSummary),
    total: rows.length ? Number(rows[0].total) : 0,
  };
}

/** Light-weight points for the map. */
export async function searchMeetingPoints(
  params: MeetingSearch,
  limit?: number,
): Promise<MeetingPoint[]> {
  const result = await getDb().execute(buildPointsSql(params, limit));
  return (result.rows as Row[]).map((r) => ({
    id: Number(r.id),
    name: String(r.name),
    weekday: Number(r.weekday),
    startTime: hhmm(r.start_time),
    latitude: Number(r.latitude),
    longitude: Number(r.longitude),
  }));
}

export interface LanguageOption {
  code: string;
  count: number;
}

/** Languages that have meetings, most common first. */
export async function listMeetingLanguages(): Promise<LanguageOption[]> {
  const result = await getDb().execute(
    sql`SELECT code, count(*)::int AS n FROM meetings, unnest(languages) AS code GROUP BY code ORDER BY n DESC, code LIMIT 60`,
  );
  return (result.rows as Row[]).map((r) => ({
    code: String(r.code),
    count: Number(r.n),
  }));
}

export async function getMeeting(id: number): Promise<MeetingDetail | null> {
  const result = await getDb().execute(
    sql`SELECT ${COLUMNS} FROM meetings m JOIN fellowships f ON f.slug = m.fellowship WHERE m.id = ${id}`,
  );
  const row = (result.rows as Row[])[0];
  if (!row) return null;

  return {
    ...toSummary(row),
    lastSeenAt: new Date(row.last_seen_at as string).toISOString(),
  };
}

/** [lng, lat, meetings there, one meeting's id] for every place, the most compact form for the world map. */
export async function searchMeetingPlaces(
  params: MeetingSearch,
): Promise<[number, number, number, number][]> {
  const result = await getDb().execute(buildPlacesSql(params));
  return (result.rows as Row[]).map((r) => [
    Number(r.lng),
    Number(r.lat),
    Number(r.n),
    Number(r.id),
  ]);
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

/** The ids of the meetings this user hearted, newest first. */
export async function listFavoriteIds(userId: number): Promise<number[]> {
  const result = await getDb().execute(
    sql`SELECT meeting_id FROM meeting_favorites WHERE user_id = ${userId} ORDER BY created_at DESC LIMIT 500`,
  );
  return (result.rows as Row[]).map((r) => Number(r.meeting_id));
}

/** Hearts a meeting. Returns false when the meeting does not exist. */
export async function addFavorite(
  userId: number,
  meetingId: number,
): Promise<boolean> {
  const result = await getDb().execute(
    sql`INSERT INTO meeting_favorites (user_id, meeting_id) SELECT ${userId}, m.id FROM meetings m WHERE m.id = ${meetingId} ON CONFLICT DO NOTHING RETURNING meeting_id`,
  );
  if (result.rows.length) return true;
  const exists = await getDb().execute(
    sql`SELECT 1 FROM meeting_favorites WHERE user_id = ${userId} AND meeting_id = ${meetingId}`,
  );
  return exists.rows.length > 0;
}

export async function removeFavorite(
  userId: number,
  meetingId: number,
): Promise<void> {
  await getDb().execute(
    sql`DELETE FROM meeting_favorites WHERE user_id = ${userId} AND meeting_id = ${meetingId}`,
  );
}

export async function isFavorite(
  userId: number,
  meetingId: number,
): Promise<boolean> {
  const result = await getDb().execute(
    sql`SELECT 1 FROM meeting_favorites WHERE user_id = ${userId} AND meeting_id = ${meetingId}`,
  );
  return result.rows.length > 0;
}

/** The slugs of the events this user hearted, newest first. */
export async function listEventFavorites(userId: number): Promise<string[]> {
  const result = await getDb().execute(
    sql`SELECT slug FROM event_favorites WHERE user_id = ${userId} ORDER BY created_at DESC LIMIT 500`,
  );
  return (result.rows as Row[]).map((r) => String(r.slug));
}

export async function setEventFavorite(
  userId: number,
  slug: string,
  on: boolean,
): Promise<void> {
  await getDb().execute(
    on
      ? sql`INSERT INTO event_favorites (user_id, slug) VALUES (${userId}, ${slug}) ON CONFLICT DO NOTHING`
      : sql`DELETE FROM event_favorites WHERE user_id = ${userId} AND slug = ${slug}`,
  );
}
