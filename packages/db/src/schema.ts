import { sql } from "drizzle-orm";
import {
  bigserial,
  boolean,
  customType,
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
  ],
);
