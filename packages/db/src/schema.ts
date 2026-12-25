import { sql } from "drizzle-orm";
import {
  bigint,
  bigserial,
  boolean,
  customType,
  date,
  doublePrecision,
  index,
  integer,
  pgTable,
  smallint,
  text,
  time,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

const geography = customType<{ data: string }>({
  dataType() {
    return "geography(Point,4326)";
  },
});

export const addictions = pgTable("addictions", {
  slug: text("slug").primaryKey(),
  name: text("name").notNull(),
  sortOrder: integer("sort_order").notNull(),
});

export const fellowships = pgTable("fellowships", {
  slug: text("slug").primaryKey(),
  name: text("name").notNull(),
  addictions: text("addictions").array().notNull(),
  /** recovery = for people in recovery; family = for their friends and family. */
  audience: text("audience").notNull().default("recovery"),
});

export const meetings = pgTable(
  "meetings",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    /** Where the listing came from, for example "bmlt:112". Deleting is scoped to one source. */
    source: text("source").notNull(),
    sourceId: text("source_id").notNull(),
    fellowship: text("fellowship")
      .notNull()
      .references(() => fellowships.slug),
    name: text("name").notNull(),
    /** 0 = Sunday ... 6 = Saturday, in the meeting's own time zone. */
    weekday: smallint("weekday").notNull(),
    /** Local start time at the meeting. */
    startTime: time("start_time").notNull(),
    durationMinutes: integer("duration_minutes"),
    /** IANA time zone, for example "Europe/Berlin". */
    timezone: text("timezone"),
    /** in_person, online or hybrid */
    venue: text("venue").notNull(),
    locationName: text("location_name"),
    address: text("address"),
    city: text("city"),
    region: text("region"),
    postalCode: text("postal_code"),
    country: text("country"),
    latitude: doublePrecision("latitude"),
    longitude: doublePrecision("longitude"),
    geo: geography("geo"),
    onlineUrl: text("online_url"),
    onlinePhone: text("online_phone"),
    /** Normalised tags (open, closed, women, men, wheelchair, ...). */
    formats: text("formats")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    /** The source's own format codes, kept as they were. */
    sourceFormats: text("source_formats")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    /** Languages spoken at the meeting, as lower-case ISO 639 codes (for example "es"). */
    languages: text("languages")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    notes: text("notes"),
    sourceUrl: text("source_url"),
    /** The original list this meeting came from, for credit. */
    sourceName: text("source_name"),
    /** True when the point is only a town centre, so it must not be used for directions. */
    approximate: boolean("approximate").notNull().default(false),
    firstSeenAt: timestamp("first_seen_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("meetings_source_uq").on(t.source, t.sourceId),
    index("meetings_geo_idx").using("gist", t.geo),
    index("meetings_weekday_idx").on(t.weekday),
    index("meetings_fellowship_idx").on(t.fellowship),
    index("meetings_source_seen_idx").on(t.source, t.lastSeenAt),
    // Name search (`ILIKE '%text%'`); pg_trgm is enabled by migrate.ts.
    index("meetings_name_trgm_idx").using("gin", t.name.op("gin_trgm_ops")),
  ],
);

/**
 * Health information from MedlinePlus (US National Library of Medicine), one row per topic and language.
 * The importer fills it; the website only reads it. The summary is already cleaned HTML.
 */
export const healthTopics = pgTable(
  "health_topics",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    /** Our name for the topic, for example "alcohol-use-disorder". The list is in `@swoli/resources`. */
    slug: text("slug").notNull(),
    /** en or es */
    language: text("language").notNull(),
    medlineId: integer("medline_id").notNull(),
    title: text("title").notNull(),
    alsoCalled: text("also_called")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    summaryHtml: text("summary_html").notNull(),
    /** The topic's page on MedlinePlus. */
    sourceUrl: text("source_url").notNull(),
    /** The date of the MedlinePlus file this came from. */
    sourceDate: date("source_date", { mode: "string" }).notNull(),
    fetchedAt: timestamp("fetched_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [uniqueIndex("health_topics_slug_language_uq").on(t.slug, t.language)],
);

/** A sign-in name only: no real name, no email. */
export const users = pgTable(
  "users",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    /** Lower-case, so names are unique regardless of case. */
    username: text("username").notNull(),
    /** scrypt hash with its own salt and parameters; never the password. */
    passwordHash: text("password_hash").notNull(),
    soberDate: date("sober_date", { mode: "string" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [uniqueIndex("users_username_uq").on(t.username)],
);

/** Only a hash of the random session token is stored. */
export const sessions = pgTable(
  "sessions",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    userId: bigint("user_id", { mode: "number" })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("sessions_token_hash_uq").on(t.tokenHash),
    index("sessions_user_idx").on(t.userId),
  ],
);

export const meetingFavorites = pgTable(
  "meeting_favorites",
  {
    userId: bigint("user_id", { mode: "number" })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    meetingId: bigint("meeting_id", { mode: "number" })
      .notNull()
      .references(() => meetings.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("meeting_favorites_uq").on(t.userId, t.meetingId),
    index("meeting_favorites_meeting_idx").on(t.meetingId),
  ],
);

/** Hearted events, by slug: curated events live in code, so there is no row to reference. */
export const eventFavorites = pgTable(
  "event_favorites",
  {
    userId: bigint("user_id", { mode: "number" })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    slug: text("slug").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [uniqueIndex("event_favorites_uq").on(t.userId, t.slug)],
);

/** An up (+1) or down (-1) vote on a meeting. One vote per person per meeting. */
export const meetingVotes = pgTable(
  "meeting_votes",
  {
    userId: bigint("user_id", { mode: "number" })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    meetingId: bigint("meeting_id", { mode: "number" })
      .notNull()
      .references(() => meetings.id, { onDelete: "cascade" }),
    value: smallint("value").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("meeting_votes_uq").on(t.userId, t.meetingId),
    index("meeting_votes_meeting_idx").on(t.meetingId),
  ],
);

/** An up (+1) or down (-1) vote on a curated activity, by slug (activities live in code, like event favorites). */
export const activityVotes = pgTable(
  "activity_votes",
  {
    userId: bigint("user_id", { mode: "number" })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    slug: text("slug").notNull(),
    value: smallint("value").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("activity_votes_uq").on(t.userId, t.slug),
    index("activity_votes_slug_idx").on(t.slug),
  ],
);

/** One-time codes for getting back into an account. Only hashes are kept. */
export const recoveryCodes = pgTable(
  "recovery_codes",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    userId: bigint("user_id", { mode: "number" })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    codeHash: text("code_hash").notNull(),
    usedAt: timestamp("used_at", { withTimezone: true }),
  },
  (t) => [index("recovery_codes_user_idx").on(t.userId)],
);

/** Sign-up challenges already solved, so a solution cannot be used twice. Kept until they expire. */
export const usedChallenges = pgTable("used_challenges", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});

/** Dated events imported from intergroup calendars. */
export const events = pgTable(
  "events",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    /** The feed it came from, for example "nassau". Deleting is scoped to one source. */
    source: text("source").notNull(),
    sourceId: text("source_id").notNull(),
    addiction: text("addiction").notNull(),
    kind: text("kind").notNull(),
    /** An `ActivityCity` slug. */
    city: text("city").notNull(),
    title: text("title").notNull(),
    organization: text("organization").notNull(),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    timezone: text("timezone").notNull(),
    allDay: boolean("all_day").notNull().default(false),
    locationName: text("location_name"),
    address: text("address"),
    latitude: doublePrecision("latitude"),
    longitude: doublePrecision("longitude"),
    borough: text("borough"),
    online: boolean("online").notNull().default(false),
    sourceUrl: text("source_url").notNull(),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("events_source_uq").on(t.source, t.sourceId),
    index("events_ends_idx").on(t.endsAt),
  ],
);

/** One reading per set, language and day of the year (1–365). Read-only for the web app. */
export const dailyReadings = pgTable(
  "daily_readings",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    /** The topic set, for example "general". Topic sets can be added later without schema changes. */
    set: text("set").notNull(),
    /** BCP 47 language tag ("en", "es"). Falls back to "en" when a row is missing. */
    language: text("language").notNull().default("en"),
    day: smallint("day").notNull(),
    theme: text("theme").notNull(),
    angle: text("angle").notNull(),
    quote: text("quote").notNull(),
    reflection: text("reflection").notNull(),
  },
  (t) => [
    uniqueIndex("daily_readings_set_language_day_uq").on(
      t.set,
      t.language,
      t.day,
    ),
  ],
);
