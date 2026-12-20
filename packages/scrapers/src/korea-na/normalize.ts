import type { MeetingFormat } from "@swoli/db";
import type { NormalizedMeeting } from "../normalize.ts";
import { scrubNotes, stripControl } from "../scrub.ts";
import { deriveSignals } from "../signals.ts";
import type { KoreaNaMeeting } from "./client.ts";

const WEEKDAYS: Record<string, number> = {
  sunday: 0,
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6,
};

export interface GeocodedPoint {
  latitude: number;
  longitude: number;
}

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

export function koreaNaVenue(
  format: string | null | undefined,
): NormalizedMeeting["venue"] | null {
  if (format === "offline") return "in_person";
  if (format === "hybrid") return "hybrid";
  if (format === "online") return "online";
  return null;
}

/** Cleans one nakorea.org meeting. Returns null when it cannot be shown or has no joinable online link. */
export function normalizeKoreaNaMeeting(
  raw: KoreaNaMeeting,
  point: GeocodedPoint | null,
): NormalizedMeeting | null {
  if (raw.isActive === false) return null;
  const sourceId = raw.id == null ? "" : String(raw.id).trim();
  const name = text(raw.meetingName);
  const weekday = raw.weekday ? WEEKDAYS[raw.weekday.toLowerCase()] : undefined;
  const start = raw.startTime?.match(/^(\d{2}):(\d{2})/);
  const venue = koreaNaVenue(raw.format);
  if (
    !sourceId ||
    !name ||
    weekday == null ||
    !start ||
    Number(start[1]) > 23 ||
    Number(start[2]) > 59 ||
    !venue
  ) {
    return null;
  }

  const latitude = point?.latitude ?? null;
  const longitude = point?.longitude ?? null;
  if (venue !== "online" && (latitude == null || longitude == null)) {
    return null;
  }
  // The Korea NA API has no online join details; an online-only listing cannot be joined from it.
  if (venue === "online") return null;

  const notes = scrubNotes(raw.note);
  const label = `${name}\n${notes ?? ""}`;
  const formats: MeetingFormat[] = [];
  if (raw.isPublic === true) formats.push("open");
  if (/여성|women/i.test(label)) formats.push("women");
  if (/성소수자|무지개|lgbt|queer/i.test(label)) formats.push("lgbtq");
  const language = /영어|english/i.test(label) ? "en" : "ko";

  return {
    source: "korea-na",
    sourceId,
    fellowship: "na",
    name,
    weekday,
    startTime: `${start[1]}:${start[2]}:00`,
    durationMinutes: null,
    timezone: "Asia/Seoul",
    venue,
    locationName: text(raw.venue),
    address: text(raw.address),
    city: null,
    region: text(raw.region),
    postalCode: null,
    country: "South Korea",
    latitude,
    longitude,
    onlineUrl: null,
    onlinePhone: null,
    formats: deriveSignals(name, notes, formats),
    sourceFormats: raw.format ? [raw.format] : [],
    languages: [language],
    notes,
    sourceUrl: httpUrl(raw.sourceUrl) ?? "https://nakorea.org/meetings",
    sourceName: "Narcotics Anonymous Korea",
    approximate: true,
  };
}
