import tzlookup from "tz-lookup";
import type { MEETING_FORMATS } from "@swoli/db";
import {
  emptyFormatIndex,
  isTemporarilyClosed,
  languageTypesOf,
  tagsOf,
  worldIdsOf,
  type FormatIndex,
} from "./formats.ts";
import { listingLanguage } from "./languages.ts";
import { deriveSignals } from "./signals.ts";
import {
  stripControl,
  cleanPhone,
  scrubJoinInfo,
  scrubNotes,
} from "./scrub.ts";

export interface BmltServer {
  /** The server's id in the aggregator's server list (`sourceId`); meetings are stored under `bmlt:<id>`. */
  id: string;
  /** The server's id inside the aggregator, used to ask for its meetings and formats. */
  aggregatorId: string;
  name: string;
  url: string;
}

/** A meeting as returned by the BMLT aggregator. Values are strings except `source_id` (a JSON number), and any may be missing or empty. */
export type BmltMeeting = Record<string, string | undefined>;

export interface NormalizedMeeting {
  source: string;
  sourceId: string;
  fellowship: string;
  name: string;
  weekday: number;
  startTime: string;
  durationMinutes: number | null;
  timezone: string | null;
  venue: "in_person" | "online" | "hybrid";
  locationName: string | null;
  address: string | null;
  city: string | null;
  region: string | null;
  postalCode: string | null;
  country: string | null;
  latitude: number | null;
  longitude: number | null;
  onlineUrl: string | null;
  onlinePhone: string | null;
  formats: (typeof MEETING_FORMATS)[number][];
  sourceFormats: string[];
  /** Languages spoken at the meeting (ISO codes); empty when unknown. */
  languages: string[];
  notes: string | null;
  sourceUrl: string;
  /** The original list, for credit. */
  sourceName: string | null;
  /** True when the point is only roughly right. */
  approximate: boolean;
}

const COUNTRIES: Record<string, string> = {
  us: "United States",
  usa: "United States",
  "united states": "United States",
  "u.s.a.": "United States",
};

function text(value: string | undefined, max = 255): string | null {
  const trimmed = value
    ? stripControl(value).replace(/\s+/g, " ").trim()
    : undefined;
  return trimmed ? trimmed.slice(0, max) : null;
}

function validTimezone(zone: string | undefined): string | null {
  if (!zone) return null;
  try {
    new Intl.DateTimeFormat("en", { timeZone: zone });
    return zone;
  } catch {
    return null;
  }
}

function coordinate(value: string | undefined, limit: number): number | null {
  const n = Number(value);
  return Number.isFinite(n) && n !== 0 && Math.abs(n) <= limit ? n : null;
}

function httpUrl(value: string | undefined): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  try {
    const url = new URL(trimmed);
    return url.protocol === "https:" || url.protocol === "http:"
      ? url.toString().slice(0, 500)
      : null;
  } catch {
    return null;
  }
}

function minutes(duration: string | undefined): number | null {
  const m = duration?.match(/^(\d+):(\d{2})/);
  if (!m) return null;
  const total = Number(m[1]) * 60 + Number(m[2]);
  return total > 0 && total <= 24 * 60 ? total : null;
}

/** An explicit language type ("Español") wins; otherwise the language the listing is written in. */
function languagesOf(raw: BmltMeeting, formatIndex: FormatIndex): string[] {
  const typed = languageTypesOf(raw, formatIndex);
  if (typed.length) return typed;
  const listing = listingLanguage(raw.lang_enum);
  return listing ? [listing] : [];
}

/** Cleans one BMLT listing. Returns null if it cannot be shown (no name, day or time). */
export function normalizeBmltMeeting(
  raw: BmltMeeting,
  server: BmltServer,
  formatIndex: FormatIndex = emptyFormatIndex(),
): NormalizedMeeting | null {
  // The aggregator renumbers `id_bigint`; `source_id` is the id on the meeting's own server, so stored listings keep their ids.
  const sourceId = String(raw.source_id ?? "").trim();
  const name = text(raw.meeting_name);
  const weekday = Number(raw.weekday_tinyint) - 1; // BMLT: 1 = Sunday
  const start = raw.start_time?.match(/^(\d{2}):(\d{2})/);
  if (
    !sourceId ||
    !name ||
    !Number.isInteger(weekday) ||
    weekday < 0 ||
    weekday > 6 ||
    !start
  )
    return null;
  if (Number(start[1]) > 23 || Number(start[2]) > 59) return null;

  const latitude = coordinate(raw.latitude, 90);
  const longitude = coordinate(raw.longitude, 180);
  const hasPoint = latitude != null && longitude != null;

  let timezone = validTimezone(raw.time_zone);
  if (!timezone && hasPoint) {
    try {
      timezone = validTimezone(tzlookup(latitude, longitude));
    } catch {
      timezone = null;
    }
  }

  const onlineUrl = httpUrl(raw.virtual_meeting_link);
  const phoneText = text(raw.phone_meeting_number, 120);
  const onlinePhone = cleanPhone(phoneText);
  // Instructions typed into the phone field are kept as notes instead.
  const phoneNote = phoneText && !onlinePhone ? scrubJoinInfo(phoneText) : null;
  const street = text(raw.location_street);
  let venue: NormalizedMeeting["venue"];
  if (raw.venue_type === "2") venue = "online";
  else if (raw.venue_type === "3") venue = "hybrid";
  else if (raw.venue_type === "1") venue = "in_person";
  else if ((onlineUrl || onlinePhone) && !street) venue = "online";
  else if (onlineUrl || onlinePhone) venue = "hybrid";
  else venue = "in_person";

  // An in-person meeting without a point cannot be found by place, so it is not useful here.
  if (venue === "in_person" && !hasPoint) return null;
  // Online meetings need a way to join.
  if (venue === "online" && !onlineUrl && !onlinePhone && !phoneNote)
    return null;

  const sourceFormats = (raw.formats ?? "")
    .split(",")
    .map((f) => f.replace("♿", "").trim())
    .filter(Boolean);
  const worldIds = worldIdsOf(raw, formatIndex);
  if (isTemporarilyClosed(worldIds)) return null;
  const formats = tagsOf(worldIds);

  const country = text(raw.location_nation, 80);
  const joinInfo =
    venue === "in_person"
      ? null
      : scrubJoinInfo(raw.virtual_meeting_additional_info);
  const notes =
    [
      scrubNotes(raw.location_info),
      scrubNotes(raw.comments),
      joinInfo,
      venue === "in_person" ? null : phoneNote,
    ]
      .filter(Boolean)
      .join("\n") || null;

  return {
    source: `bmlt:${server.id}`,
    sourceId,
    fellowship: "na",
    name,
    weekday,
    startTime: `${start[1]}:${start[2]}:00`,
    durationMinutes: minutes(raw.duration_time),
    timezone,
    venue,
    locationName: text(raw.location_text),
    address: street,
    city: text(raw.location_municipality) ?? text(raw.location_city_subsection),
    region: text(raw.location_province) ?? text(raw.location_sub_province),
    postalCode: text(raw.location_postal_code_1, 20),
    country: country ? (COUNTRIES[country.toLowerCase()] ?? country) : null,
    latitude: hasPoint ? latitude : null,
    longitude: hasPoint ? longitude : null,
    onlineUrl,
    onlinePhone,
    formats: deriveSignals(name, notes, formats),
    sourceFormats: sourceFormats.slice(0, 20),
    languages: languagesOf(raw, formatIndex),
    notes: notes ? notes.slice(0, 900) : null,
    sourceUrl: server.url,
    sourceName: server.name,
    approximate: false,
  };
}
