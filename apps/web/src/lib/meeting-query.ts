import {
  MEETING_FORMATS,
  VENUES,
  type MeetingAudience,
  type MeetingFormat,
  type MeetingSearch,
  type Venue,
} from "@swoli/db";

/** Meeting types that were renamed, so saved links that use the old names keep working. */
const RENAMED_FORMATS: Record<string, string> = {
  young_people: "youth",
  people_of_color: "bipoc",
  native_american: "bipoc",
};

export const RADII_KM = [5, 10, 25, 50, 100, 200] as const;
export const DEFAULT_RADIUS_KM = 25;
export const TIMES_OF_DAY = [
  "morning",
  "afternoon",
  "evening",
  "overnight",
] as const;
export type TimeOfDay = (typeof TIMES_OF_DAY)[number];

/** How the meeting types are grouped in the filter. */
export const FORMAT_GROUPS = [
  {
    key: "groupWho",
    formats: [
      "open",
      "closed",
      "women",
      "men",
      "lgbtq",
      "youth",
      "seniors",
      "bipoc",
      "professionals",
      "dual_diagnosis",
      "beginners",
      "children_welcome",
    ],
  },
  {
    key: "groupWelcome",
    formats: ["lgbtq_friendly", "lgbtq_likely", "secular", "secular_friendly"],
  },
  {
    key: "groupFormat",
    formats: [
      "speaker",
      "discussion",
      "step_study",
      "topic",
      "literature",
      "traditions",
      "meditation",
      "candlelight",
    ],
  },
  {
    key: "groupAccess",
    formats: [
      "wheelchair",
      "non_smoking",
      "fragrance_free",
      "deaf",
      "blind",
      "outdoor",
    ],
  },
] as const satisfies readonly {
  key: string;
  formats: readonly MeetingFormat[];
}[];

const TIME_RANGES: Record<TimeOfDay, [string, string]> = {
  morning: ["05:00", "11:59"],
  afternoon: ["12:00", "16:59"],
  evening: ["17:00", "23:59"],
  overnight: ["00:00", "04:59"],
};

export interface FinderQuery {
  /** What the visitor typed. */
  place: string;
  /** Show only meetings whose name contains `place` ("See all" from the name matches). */
  byName: boolean;
  lat: number | null;
  lng: number | null;
  radiusKm: number;
  days: number[];
  when: TimeOfDay | null;
  venue: "any" | Venue;
  formats: MeetingFormat[];
  /** Meetings for people in recovery (the default) or for their friends and family. */
  audience: MeetingAudience;
  /** "" = any language (the visitor's languages first), "mine" = only the visitor's languages, or one ISO code. */
  language: string;
}

/** About 1 km. Exact positions are never needed, kept or put in a URL. */
export function roundCoordinate(value: number): number {
  return Math.round(value * 100) / 100;
}

function number(value: string | null, min: number, max: number): number | null {
  if (value == null || value.trim() === "") return null;
  const n = Number(value);
  return Number.isFinite(n) && n >= min && n <= max ? n : null;
}

function parseLanguage(value: string | null): string {
  const v = value?.trim().toLowerCase() ?? "";
  return v === "mine" || /^[a-z]{2,3}$/.test(v) ? v : "";
}

/** Reads the finder options from a URL. Anything unexpected is ignored, never trusted. */
export function parseFinderQuery(params: URLSearchParams): FinderQuery {
  const lat = number(params.get("lat"), -90, 90);
  const lng = number(params.get("lng"), -180, 180);
  const hasPoint = lat != null && lng != null;

  const radius = Number(params.get("r"));
  const days = [...new Set(params.getAll("day").map(Number))].filter(
    (d) => Number.isInteger(d) && d >= 0 && d <= 6,
  );
  const when = params.get("when");
  const venue = params.get("venue");

  return {
    place: (params.get("q") ?? "").trim().slice(0, 100),
    byName: params.get("by") === "name",
    lat: hasPoint ? roundCoordinate(lat) : null,
    lng: hasPoint ? roundCoordinate(lng) : null,
    radiusKm: (RADII_KM as readonly number[]).includes(radius)
      ? radius
      : DEFAULT_RADIUS_KM,
    days: days.sort(),
    when: (TIMES_OF_DAY as readonly string[]).includes(when ?? "")
      ? (when as TimeOfDay)
      : null,
    venue: (VENUES as readonly string[]).includes(venue ?? "")
      ? (venue as Venue)
      : "any",
    audience: params.get("for") === "family" ? "family" : "recovery",
    language: parseLanguage(params.get("lang")),
    formats: [
      ...new Set(params.getAll("fmt").map((f) => RENAMED_FORMATS[f] ?? f)),
    ].filter((f): f is MeetingFormat =>
      (MEETING_FORMATS as readonly string[]).includes(f),
    ),
  };
}

/** Turns a finder query into the database search. */
export function toSearch(
  query: FinderQuery,
  addiction: string | null,
  /** The languages the visitor uses (the site's language plus their browser's). */
  visitorLanguages: string[] = [],
): MeetingSearch {
  const range = query.when ? TIME_RANGES[query.when] : null;
  const mine = query.language === "mine" && visitorLanguages.length > 0;
  const chosen =
    query.language && query.language !== "mine" ? query.language : null;

  // Asks for "next occurrence" ordering; the database works out each meeting's local time itself.
  const now = new Date();
  const nowForSort = {
    weekday: now.getDay(),
    time: `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`,
  };

  return {
    lat: query.lat ?? undefined,
    lng: query.lng ?? undefined,
    radiusKm: query.lat != null ? query.radiusKm : undefined,
    days: query.days.length ? query.days : undefined,
    fromTime: range?.[0],
    toTime: range?.[1],
    venues:
      query.venue === "any"
        ? undefined
        : query.venue === "in_person"
          ? ["in_person", "hybrid"]
          : [query.venue],
    formats: query.formats.length ? query.formats : undefined,
    audience: query.audience,
    // "Only my languages" keeps meetings that do not list a language; a chosen language does not.
    languages: chosen ? [chosen] : mine ? visitorLanguages : undefined,
    includeUnknownLanguage: mine || undefined,
    // Unless one language was chosen, the visitor's languages come first, most preferred first.
    preferLanguages:
      !chosen && visitorLanguages.length ? visitorLanguages : undefined,
    addiction,
    now: nowForSort,
  };
}

/** The same filters anywhere in the world, for meetings whose name contains the search text. */
export function toNameSearch(
  query: FinderQuery,
  addiction: string | null,
  visitorLanguages: string[] = [],
): MeetingSearch {
  return {
    ...toSearch(
      { ...query, lat: null, lng: null },
      addiction,
      visitorLanguages,
    ),
    name: query.place,
  };
}

/** Serialises a query back into URL parameters (for links and redirects). */
export function finderParams(query: Partial<FinderQuery>): URLSearchParams {
  const p = new URLSearchParams();
  if (query.place) p.set("q", query.place);
  if (query.byName) p.set("by", "name");
  if (query.lat != null && query.lng != null) {
    p.set("lat", String(roundCoordinate(query.lat)));
    p.set("lng", String(roundCoordinate(query.lng)));
  }
  if (query.radiusKm && query.radiusKm !== DEFAULT_RADIUS_KM)
    p.set("r", String(query.radiusKm));
  query.days?.forEach((d) => p.append("day", String(d)));
  if (query.when) p.set("when", query.when);
  if (query.venue && query.venue !== "any") p.set("venue", query.venue);
  query.formats?.forEach((f) => p.append("fmt", f));
  if (query.audience === "family") p.set("for", "family");
  if (query.language) p.set("lang", query.language);
  return p;
}
