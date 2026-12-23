import type { schema } from "@swoli/db";
import { htmlToText, type EventKind } from "@swoli/resources";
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
  ["marathon", /al[ck]athon|marathon|soberthon/i],
  ["party", /\bparty\b|\bdance\b|new year['’]?s eve|\bgala\b/i],
  ["convention", /convention|conference|round-?up/i],
  ["workshop", /workshop/i],
  [
    "social",
    /dinner|banquet|breakfast|picnic|barbecue|\bbbq\b|luncheon|brunch|anniversary|celebration|potluck|bowling|game night/i,
  ],
];

export function classify(title: string): EventKind | null {
  return KINDS.find(([, pattern]) => pattern.test(title))?.[0] ?? null;
}

const utc = (value: string) => new Date(`${value.replace(" ", "T")}Z`);

function coordinate(value: TribeVenue["geo_lat"]): number | null {
  const n = Number(value);
  return value != null && value !== "" && Number.isFinite(n) ? n : null;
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
  const kind = classify(title);
  const startsAt = utc(raw.utc_start_date);
  const endsAt = utc(raw.utc_end_date);
  if (!kind || !raw.url.startsWith("https://")) return null;
  if (Number.isNaN(startsAt.getTime()) || Number.isNaN(endsAt.getTime())) {
    return null;
  }

  const venues = [raw.venue ?? []].flat();
  const physical = venues.find((v) => v.address);
  const online =
    venues.some((v) => /online|virtual|zoom/i.test(v.venue ?? "")) ||
    /virtual|hybrid/i.test(raw.title);
  const latitude = coordinate(physical?.geo_lat);
  const longitude = coordinate(physical?.geo_lng);
  const located = latitude != null && longitude != null;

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
    timezone: raw.timezone,
    allDay: raw.all_day ?? false,
    locationName: physical?.venue ? htmlToText(physical.venue) : null,
    address: physical
      ? htmlToText(
          [
            physical.address,
            physical.city,
            `${physical.state ?? physical.stateprovince ?? source.region} ${physical.zip ?? ""}`.trim(),
          ]
            .filter(Boolean)
            .join(", "),
        )
      : null,
    latitude: located ? latitude : null,
    longitude: located ? longitude : null,
    online,
    sourceUrl: raw.url,
  };
}
