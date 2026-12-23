import {
  databaseConfigured,
  describeDbError,
  listUpcomingEvents,
  type AddictionSlug,
  type EventRow,
} from "@swoli/db";
import {
  EVENTS,
  forTopic,
  localized,
  upcomingEvents,
  type EventKind,
  type SoberEvent,
} from "@swoli/resources";
import type { ActivityMapPoint } from "../components/ActivityMap.tsx";
import { TtlCache } from "./cache.ts";
import type { FinderQuery } from "./meeting-query.ts";
import { distanceKm } from "./nearest-city.ts";

function whenText(row: EventRow, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    weekday: "short",
    month: "short",
    day: "numeric",
    ...(row.allDay ? {} : { hour: "numeric", minute: "2-digit" }),
    timeZone: row.timezone,
  }).formatRange(row.startsAt, row.endsAt);
}

export function eventFromRow(row: EventRow): SoberEvent {
  return {
    slug: `${row.source}-${row.sourceId}`,
    kind: row.kind as EventKind,
    topic: row.addiction as AddictionSlug,
    city: row.city,
    name: { en: row.title, es: row.title },
    organization: row.organization,
    start: row.startsAt.toISOString(),
    end: row.endsAt.toISOString(),
    timezone: row.timezone,
    when: { en: whenText(row, "en-US"), es: whenText(row, "es-US") },
    ...(row.latitude != null && row.longitude != null
      ? {
          place: {
            name: row.locationName ?? row.organization,
            address: row.address ?? "",
            lat: row.latitude,
            lng: row.longitude,
          },
        }
      : {}),
    isOnline: row.online,
    url: row.sourceUrl,
  };
}

/** Curated and imported events still to come, soonest first; a recurring one appears once. */
export function mergeEvents(
  curated: readonly SoberEvent[],
  rows: readonly EventRow[],
  now: Date,
): SoberEvent[] {
  // The same event written by hand: same start, same postal code.
  const imported = rows.filter((row) => {
    const zip = row.address?.match(/\b\d{5}\b(?!.*\b\d{5}\b)/)?.[0];
    return !(
      zip &&
      curated.some(
        (e) =>
          Date.parse(e.start) === row.startsAt.getTime() &&
          e.place?.address.includes(zip),
      )
    );
  });
  const seen = new Set<string>();
  return upcomingEvents(
    [...curated, ...imported.map(eventFromRow)],
    now,
  ).filter((e) => {
    const key = `${e.organization}\n${e.name.en}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

const rowCache = new TtlCache<EventRow[]>(10 * 60_000, 1);

/** Every upcoming event. Without a database (or when it fails) only the curated ones. */
export async function getEvents(now = new Date()): Promise<SoberEvent[]> {
  let rows: EventRow[] = [];
  if (databaseConfigured()) {
    try {
      rows = await rowCache.getOrLoad("all", () => listUpcomingEvents(now));
    } catch (error) {
      console.error("Events lookup failed", describeDbError(error));
    }
  }
  return mergeEvents(EVENTS, rows, now);
}

/** A diamond map pin for each event that has a place. */
export function eventPoints(
  events: readonly SoberEvent[],
  locale: string,
  href: (event: SoberEvent) => string = (e) => `#event-${e.slug}`,
): ActivityMapPoint[] {
  return events.flatMap((event) =>
    event.place
      ? [
          {
            id: `event-${event.slug}`,
            name: localized(event.name, locale),
            detail: localized(event.when, locale),
            lng: event.place.lng,
            lat: event.place.lat,
            href: href(event),
            event: true,
          },
        ]
      : [],
  );
}

const MEETING_WINDOW_MS = 14 * 86_400_000;

/** The weekdays (0 = Sunday) an event touches, in its own time zone. */
function weekdays(event: SoberEvent): Set<number> {
  const format = new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    timeZone: event.timezone,
  });
  const names = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const end = Date.parse(event.end) - 1;
  const days = new Set<number>([names.indexOf(format.format(end))]);
  for (let t = Date.parse(event.start); t < end; t += 86_400_000) {
    days.add(names.indexOf(format.format(t)));
  }
  return days;
}

/**
 * The meeting marathons that answer a meeting search. Time of day is ignored: marathons run for hours.
 * Meeting types and family meetings describe meetings only, so with those filters there are none.
 */
export function eventsForMeetingSearch(
  events: readonly SoberEvent[],
  query: FinderQuery,
  topic: string | null,
  visitor: readonly string[],
  byName: boolean,
  now = new Date(),
): SoberEvent[] {
  if (query.audience === "family" || query.formats.length) return [];
  const language = query.language;
  if (!(
    language === "" ||
    language === "en" ||
    (language === "mine" && visitor.includes("en"))
  )) {
    return [];
  }
  const needle = query.place.toLowerCase();
  return upcomingEvents(events, now).filter((e) => {
    if (e.kind !== "marathon" || !forTopic(e, topic)) return false;
    if (Date.parse(e.start) > now.getTime() + MEETING_WINDOW_MS) return false;
    const online = Boolean(e.online || e.isOnline);
    if (query.venue === "in_person" && !e.place) return false;
    if (query.venue === "online" && !online) return false;
    if (query.venue === "hybrid" && !(e.place && online)) return false;
    if (byName) {
      const text = `${e.name.en} ${e.name.es} ${e.organization}`.toLowerCase();
      if (!text.includes(needle)) return false;
    } else if (
      query.lat != null &&
      query.lng != null &&
      query.venue !== "online"
    ) {
      if (
        !e.place ||
        distanceKm(query.lat, query.lng, e.place.lat, e.place.lng) >
          query.radiusKm
      ) {
        return false;
      }
    }
    if (query.days.length) {
      const days = weekdays(e);
      if (!query.days.some((d) => days.has(d))) return false;
    }
    return true;
  });
}
