import tzlookup from "tz-lookup";
import { FELLOWSHIPS, type MeetingFormat } from "@swoli/db";
import type { NormalizedMeeting } from "../normalize.ts";
import {
  cleanPhone,
  scrubJoinInfo,
  scrubNotes,
  stripControl,
} from "../scrub.ts";
import { languagesFromTypes } from "../languages.ts";
import { deriveSignals } from "../signals.ts";
import type { ReachoutMeeting } from "./types.ts";

// Meeting Guide type codes (https://github.com/code4recovery/spec). Only clear matches are used.
const TYPE_TAGS: Record<string, MeetingFormat> = {
  O: "open",
  C: "closed",
  W: "women",
  M: "men",
  LGBTQ: "lgbtq",
  G: "lgbtq",
  L: "lgbtq",
  T: "lgbtq",
  BI: "lgbtq",
  NB: "lgbtq",
  Y: "youth",
  BE: "beginners",
  CF: "children_welcome",
  SP: "speaker",
  D: "discussion",
  ST: "step_study",
  TR: "traditions",
  B: "literature",
  LIT: "literature",
  "12X12": "literature",
  ABSI: "literature",
  DR: "literature",
  GR: "literature",
  LS: "literature",
  MED: "meditation",
  "11": "meditation",
  CAN: "candlelight",
  X: "wheelchair",
  A: "secular",
  POC: "bipoc",
  N: "bipoc",
  NDG: "bipoc",
  SEN: "seniors",
  P: "professionals",
  DD: "dual_diagnosis",
  FF: "fragrance_free",
  OUT: "outdoor",
  BA: "children_welcome",
  ASL: "deaf",
  "D-HOH": "deaf",
  QSL: "deaf",
  RSL: "deaf",
  "BV-I": "blind",
};

const TEMPORARILY_CLOSED = "TC";
const KNOWN_FELLOWSHIPS = new Set<string>(FELLOWSHIPS.map((f) => f.slug));
const FAMILY_FELLOWSHIPS = new Set<string>(
  FELLOWSHIPS.filter((f) => f.audience === "family").map((f) => f.slug),
);

const regionNames = new Intl.DisplayNames(["en"], { type: "region" });

function text(value: string | null | undefined, max = 255): string | null {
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

function httpUrl(value: string | null | undefined): string | null {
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

function minutesBetween(start: string, end: string | undefined): number | null {
  const s = start.match(/^(\d{2}):(\d{2})/);
  const e = end?.match(/^(\d{2}):(\d{2})/);
  if (!s || !e) return null;
  let diff =
    Number(e[1]) * 60 + Number(e[2]) - (Number(s[1]) * 60 + Number(s[2]));
  if (diff <= 0) diff += 24 * 60;
  return diff > 0 && diff <= 6 * 60 ? diff : null;
}

/** Family listings with no language type are English: Reachout family lists are English-only. */
function languagesOfListing(types: string[], fellowship: string): string[] {
  const languages = languagesFromTypes(types);
  if (languages.length === 0 && FAMILY_FELLOWSHIPS.has(fellowship))
    return ["en"];
  return languages;
}

/** Cleans one Reachout listing. Returns null if it cannot be shown or is not a fellowship we list. */
export function normalizeReachoutMeeting(
  raw: ReachoutMeeting,
): NormalizedMeeting | null {
  const fellowship = raw.fellowship?.toLowerCase();
  const sourceId =
    raw.slug ??
    (raw.reachout_id != null ? `reachout-${raw.reachout_id}` : null);
  const name = text(raw.name);
  const start = raw.time?.match(/^(\d{2}):(\d{2})/);
  if (
    !fellowship ||
    !KNOWN_FELLOWSHIPS.has(fellowship) ||
    !sourceId ||
    !name ||
    !start
  )
    return null;
  if (
    !Number.isInteger(raw.day) ||
    (raw.day as number) < 0 ||
    (raw.day as number) > 6
  )
    return null;
  if (Number(start[1]) > 23 || Number(start[2]) > 59) return null;

  const types = (raw.types ?? []).map((t) => t.toUpperCase());
  if (types.includes(TEMPORARILY_CLOSED)) return null;

  const lat = Number(raw.latitude);
  const lng = Number(raw.longitude);
  const hasPoint =
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    (lat !== 0 || lng !== 0) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180;

  let timezone = validTimezone(raw.timezone);
  if (!timezone && hasPoint) {
    try {
      timezone = validTimezone(tzlookup(lat, lng));
    } catch {
      timezone = null;
    }
  }

  const onlineUrl = httpUrl(raw.conference_url);
  const phoneText = text(raw.conference_phone, 120);
  const onlinePhone = cleanPhone(phoneText);
  const phoneNote = phoneText && !onlinePhone ? scrubJoinInfo(phoneText) : null;
  const venue: NormalizedMeeting["venue"] =
    raw.attendance_option === "online"
      ? "online"
      : raw.attendance_option === "hybrid"
        ? "hybrid"
        : "in_person";

  if (venue === "in_person" && !hasPoint) return null;
  if (venue === "online" && !onlineUrl && !onlinePhone && !phoneNote)
    return null;

  const code = text(raw.country, 2)?.toUpperCase() ?? null;
  const country =
    code && /^[A-Z]{2}$/.test(code) && code !== "ZZ"
      ? (regionNames.of(code) ?? code)
      : null;
  // Reachout's address repeats the city and postcode; the street is the part before the first comma.
  const street = text(raw.address?.split(",")[0]);

  // Notes of online meetings often carry the meeting ID and passcode, so those are kept (but links and
  // emails are not). In-person notes lose emails and phone numbers.
  const clean = venue === "in_person" ? scrubNotes : scrubJoinInfo;
  const notes =
    [
      scrubNotes(raw.location_notes),
      clean(raw.notes),
      scrubJoinInfo(raw.conference_url_notes),
      scrubJoinInfo(raw.conference_phone_notes),
      phoneNote,
    ]
      .filter(Boolean)
      .join("\n")
      .slice(0, 900) || null;

  const formats = deriveSignals(
    name,
    notes,
    [...new Set(types.map((t) => TYPE_TAGS[t]).filter(Boolean))],
    raw.secular_score,
  );

  return {
    source: `reachout:${fellowship}`,
    sourceId,
    fellowship,
    name,
    weekday: raw.day as number,
    startTime: `${start[1]}:${start[2]}:00`,
    durationMinutes: minutesBetween(raw.time as string, raw.end_time),
    timezone,
    venue,
    locationName: text(raw.location),
    address: street,
    city: text(raw.city),
    region: text(raw.state),
    postalCode: text(raw.postal_code, 20),
    country,
    latitude: hasPoint ? lat : null,
    longitude: hasPoint ? lng : null,
    approximate: raw.approximate === "yes",
    onlineUrl,
    onlinePhone,
    formats,
    sourceFormats: types.slice(0, 20),
    languages: languagesOfListing(types, fellowship),
    notes,
    sourceUrl: httpUrl(raw.url) ?? "https://reachout.kurtrasmussen.com",
    sourceName: text(raw.source),
  };
}
