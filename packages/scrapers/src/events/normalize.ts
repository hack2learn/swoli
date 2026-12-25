import type { schema } from "@swoli/db";
import { boroughOf, htmlToText, type EventKind } from "@swoli/resources";
import type { EventSource } from "./sources.ts";
import type { TribeEvent, TribeVenue } from "./tribe.ts";

export type NormalizedEvent = Omit<
  typeof schema.events.$inferInsert,
  "id" | "lastSeenAt"
>;

/** First match wins; null = business, not something to attend. */
const KINDS: readonly [EventKind | null, RegExp][] = [
  [
    null,
    /committee|business|orientation|steering|planning|\breps?\b|representative|\bGSR\b|\bDCM\b|general service|service (meeting|assembly)|intergroup meeting|monthly meeting/i,
  ],
  ["marathon", /al[ck][ao]?thon|na-?rathon|marathon|soberthon|share-?a-?thon/i],
  ["party", /\bparty\b|\bdance\b|new year['’]?s eve|\bgala\b/i],
  ["convention", /convention|conference|round-?up/i],
  ["workshop", /workshop/i],
  [
    "social",
    /dinner|banquet|breakfast|picnic|barbecue|\bbbq\b|luncheon|brunch|anniversary|celebrat(?:e|es|ed|ing|ion)|potluck|bowling|game night/i,
  ],
];

export function classify(title: string): EventKind | null {
  return KINDS.find(([, pattern]) => pattern.test(title))?.[0] ?? null;
}

const utc = (value: string) => new Date(`${value.replace(" ", "T")}Z`);

const DESCRIPTION_ADDRESS =
  /\b\d[\d-]*\s+[^,]{2,60},\s*[^,]{2,40},\s*[A-Z]{2}\s+\d{5}\b/;

function addressFromDescription(description?: string): string | null {
  if (!description) return null;
  return (
    DESCRIPTION_ADDRESS.exec(htmlToText(description).slice(0, 300))?.[0] ?? null
  );
}

const STATE_BEFORE_ZIP = /,\s*([A-Z]{2})\s+\d{5}$/;

/** The two-letter state a venue lists, or the one in its address text. Full state names are not compared. */
function venueState(venue: TribeVenue): string | undefined {
  const listed = (venue.state ?? venue.stateprovince ?? "")
    .trim()
    .toUpperCase();
  if (/^[A-Z]{2}$/.test(listed)) return listed;
  return STATE_BEFORE_ZIP.exec(htmlToText(venue.fullAddress ?? ""))?.[1];
}

function coordinate(value: TribeVenue["geo_lat"]): number | null {
  const n = Number(value);
  return value != null && value !== "" && Number.isFinite(n) ? n : null;
}

/** Feeds sometimes send "UTC+0"; Intl only accepts IANA zone names. */
function timezone(value: string): string {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value });
    return value;
  } catch {
    return "UTC";
  }
}

/** The stored row for one feed entry, or null when it is not kept. Descriptions, images and join codes stay at the source. */
export function normalizeEvent(
  raw: TribeEvent,
  source: EventSource,
): NormalizedEvent | null {
  const title = htmlToText(raw.title)
    .replace(/\*+[^*]*\*+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (source.titleExclude?.test(title)) return null;
  const kind = classify(title);
  const startsAt = utc(raw.utc_start_date);
  const endsAt = utc(raw.utc_end_date);
  if (!kind || !raw.url.startsWith("https://")) return null;
  if (Number.isNaN(startsAt.getTime()) || Number.isNaN(endsAt.getTime())) {
    return null;
  }

  const venues = [raw.venue ?? []].flat();
  const physical = venues.find((v) => v.address || v.fullAddress);
  const online =
    venues.some((v) => /online|virtual|zoom/i.test(v.venue ?? "")) ||
    /virtual|hybrid/i.test(raw.title);
  if (
    source.venueCity &&
    physical &&
    !online &&
    !source.venueCity.test(physical.city ?? "")
  ) {
    return null;
  }
  const fromDescription = physical
    ? null
    : addressFromDescription(raw.description);
  // Online events have no place to check; a listed state must match the source's.
  const state = physical
    ? online
      ? undefined
      : venueState(physical)
    : STATE_BEFORE_ZIP.exec(fromDescription ?? "")?.[1];
  if (source.region && state && state !== source.region) return null;
  const latitude = coordinate(physical?.geo_lat);
  const longitude = coordinate(physical?.geo_lng);
  const located = latitude != null && longitude != null;
  const address = physical?.fullAddress
    ? htmlToText(physical.fullAddress)
    : physical?.address
      ? htmlToText(
          [
            physical.address,
            physical.city,
            `${physical.state ?? physical.stateprovince ?? source.region} ${physical.zip ?? ""}`.trim(),
          ]
            .filter(Boolean)
            .join(", "),
        )
      : fromDescription;

  return {
    source: source.key,
    sourceId: String(raw.id),
    addiction: source.addiction,
    kind,
    city: source.city,
    title,
    organization: source.organization,
    startsAt,
    endsAt,
    timezone: timezone(raw.timezone),
    allDay: raw.all_day ?? false,
    locationName: physical?.venue ? htmlToText(physical.venue) : null,
    address,
    borough: source.city === "new-york" ? boroughOf(address) : undefined,
    latitude: located ? latitude : null,
    longitude: located ? longitude : null,
    online,
    sourceUrl: raw.url,
  };
}
