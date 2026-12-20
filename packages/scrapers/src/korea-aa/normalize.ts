import { MEETING_FORMATS, type MeetingFormat } from "@swoli/db";
import type { NormalizedMeeting } from "../normalize.ts";
import { scrubNotes, stripControl } from "../scrub.ts";
import { deriveSignals } from "../signals.ts";
import type { KoreaAaRecord } from "./parse.ts";

const KNOWN_FORMATS = new Set<string>(MEETING_FORMATS);

function text(value: string | null | undefined, max = 255): string | null {
  const trimmed = value
    ? stripControl(value).replace(/\s+/g, " ").trim()
    : undefined;
  return trimmed ? trimmed.slice(0, max) : null;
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

function coordinate(
  value: number | null | undefined,
  limit: number,
): number | null {
  return typeof value === "number" &&
    Number.isFinite(value) &&
    value !== 0 &&
    Math.abs(value) <= limit
    ? value
    : null;
}

/** Turns one committed A.A. Korea snapshot record into a listing. */
export function normalizeKoreaAaMeeting(
  raw: KoreaAaRecord,
): NormalizedMeeting | null {
  const sourceId = raw.id?.trim();
  const name = text(raw.name);
  const start = raw.startTime?.match(/^(\d{2}):(\d{2})/);
  if (
    !sourceId ||
    !name ||
    !Number.isInteger(raw.weekday) ||
    raw.weekday < 0 ||
    raw.weekday > 6 ||
    !start ||
    Number(start[1]) > 23 ||
    Number(start[2]) > 59
  ) {
    return null;
  }

  const latitude = coordinate(raw.latitude, 90);
  const longitude = coordinate(raw.longitude, 180);
  const hasPoint = latitude != null && longitude != null;
  const venue = raw.venue;
  if (venue !== "in_person" && venue !== "online" && venue !== "hybrid")
    return null;

  const onlineUrl = venue === "in_person" ? null : httpUrl(raw.onlineUrl);
  if (venue === "in_person" && !hasPoint) return null;
  if (venue === "online" && !onlineUrl) return null;

  const formats: MeetingFormat[] = [];
  if (raw.meetingType === "open") formats.push("open");
  if (raw.meetingType === "closed") formats.push("closed");
  for (const f of raw.formats ?? []) {
    if (KNOWN_FORMATS.has(f)) formats.push(f as MeetingFormat);
  }
  const notes = scrubNotes(raw.notes);
  const duration = raw.durationMinutes;

  return {
    source: "korea-aa",
    sourceId,
    fellowship: "aa",
    name,
    weekday: raw.weekday,
    startTime: `${start[1]}:${start[2]}:00`,
    durationMinutes:
      typeof duration === "number" &&
      Number.isInteger(duration) &&
      duration > 0 &&
      duration <= 24 * 60
        ? duration
        : null,
    timezone: "Asia/Seoul",
    venue,
    locationName: text(raw.locationName),
    address: text(raw.address),
    city: text(raw.city),
    region: text(raw.region),
    postalCode: null,
    country: "South Korea",
    latitude: hasPoint ? latitude : null,
    longitude: hasPoint ? longitude : null,
    onlineUrl,
    onlinePhone: null,
    formats: deriveSignals(name, notes, formats),
    sourceFormats: [
      ...new Set(
        [raw.meetingType, ...(raw.formats ?? [])].filter((f): f is string =>
          Boolean(f),
        ),
      ),
    ].slice(0, 20),
    languages: [raw.language === "en" ? "en" : "ko"],
    notes,
    sourceUrl: httpUrl(raw.sourceUrl) ?? "https://aakorea.org/meetings",
    sourceName: text(raw.sourceName),
    approximate: raw.approximate === true,
  };
}
