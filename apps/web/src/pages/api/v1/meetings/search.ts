import type { APIRoute } from "astro";
import { databaseConfigured, describeDbError } from "@swoli/db";
import { isLocale } from "../../../../i18n/locales.ts";
import { visitorLanguages } from "../../../../lib/format.ts";
import { geocodePlace } from "../../../../lib/geocode.ts";
import {
  blendEvents,
  eventsForMeetingSearch,
  getEventFavorites,
  getEvents,
} from "../../../../lib/events.ts";
import { cachedSearchMeetings } from "../../../../lib/meeting-search.ts";
import {
  parseFinderQuery,
  roundCoordinate,
  toNameSearch,
  toSearch,
} from "../../../../lib/meeting-query.ts";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json",
      "cache-control": "no-store",
      "x-robots-tag": "noindex",
    },
  });

const PAGE_SIZE = 25;

/**
 * Meeting search for the mobile app. POST, so the place and coordinates stay in the body and never reach
 * access logs. Body: { ui, topic, q, by, lat, lng, r, day[], when, venue, for, lang, fmt[], now, page }. Nothing is stored or logged.
 * Response: { meetings, total, place, pageSize, byName, named, events }. A `q` that is not a place (or `by: "name"`) searches meeting
 * names instead (`byName`); otherwise `named` holds up to 5 meetings whose name contains `q`, on the first page.
 * `events` holds the meeting marathons that answer the search and sort into this page: each has `distanceKm`
 * and `before`, the id of the meeting it precedes (null: after the last).
 */
export const POST: APIRoute = async ({ request, locals }) => {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return json({ error: "bad-request" }, 400);
  }
  const locale = isLocale(body.ui) ? body.ui : locals.locale;
  const params = new URLSearchParams();
  for (const key of [
    "q",
    "by",
    "lat",
    "lng",
    "r",
    "when",
    "venue",
    "for",
    "lang",
  ]) {
    const v = body[key];
    if (typeof v === "string" || typeof v === "number")
      params.set(key, String(v));
  }
  if (Array.isArray(body.day))
    body.day.forEach((d) => params.append("day", String(d)));
  if (Array.isArray(body.fmt))
    body.fmt
      .slice(0, 40)
      .forEach((f) => typeof f === "string" && params.append("fmt", f));
  const rawNow = body.now as { weekday?: unknown; time?: unknown } | undefined;
  const now =
    rawNow &&
    typeof rawNow.weekday === "number" &&
    typeof rawNow.time === "string"
      ? { weekday: rawNow.weekday, time: rawNow.time }
      : undefined;
  const query = parseFinderQuery(params);
  let place: string | null = null;

  let byName = query.byName && query.place !== "";
  if (!byName && query.lat == null && query.place) {
    const found = await geocodePlace(query.place, locale);
    if (found) {
      query.lat = roundCoordinate(found.lat);
      query.lng = roundCoordinate(found.lng);
      place = found.label;
    } else byName = true; // Not a place: try it as a meeting name.
  }
  if (!databaseConfigured()) return json({ error: "unavailable" }, 503);

  const topic =
    typeof body.topic === "string" && /^[a-z-]{1,40}$/.test(body.topic)
      ? body.topic
      : null;
  const page = Math.max(0, Math.min(Number(body.page) || 0, 40));
  try {
    const visitor = [
      ...visitorLanguages(request.headers.get("accept-language"), locale),
    ];
    const common = {
      preferLanguages: undefined,
      userId: locals.user?.id,
      // Without one, the search keeps its own default, so results are still ordered by next occurrence.
      ...(now && { now }),
    };
    const nameSearch = { ...toNameSearch(query, topic, visitor), ...common };
    // One meeting from the page before tells where this page's events start.
    const extra = page > 0 ? 1 : 0;
    const search = {
      ...(byName
        ? nameSearch
        : { ...toSearch(query, topic, visitor), ...common }),
      limit: PAGE_SIZE + extra,
      offset: page * PAGE_SIZE - extra,
    };
    const [result, named] = await Promise.all([
      cachedSearchMeetings(search),
      !byName && query.place && page === 0
        ? cachedSearchMeetings({ ...nameSearch, limit: 5, offset: 0 })
        : null,
    ]);
    const meetings = result.meetings.slice(extra);
    const events = blendEvents(
      meetings,
      eventsForMeetingSearch(await getEvents(), query, topic, visitor, byName),
      {
        favorites: await getEventFavorites(locals.user?.id),
        previous: extra ? (result.meetings[0] ?? null) : null,
        isLast: page * PAGE_SIZE + meetings.length >= result.total,
        point:
          query.lat != null &&
          query.lng != null &&
          query.venue !== "online" &&
          !byName
            ? { lat: query.lat, lng: query.lng }
            : null,
      },
    );
    // byName stays false when nothing matched, so the app shows its usual "no meetings" card.
    return json({
      ...result,
      meetings,
      place,
      pageSize: PAGE_SIZE,
      byName: byName && result.total > 0,
      named,
      events,
    });
  } catch (error) {
    console.error("App meeting search failed", describeDbError(error));
    return json({ error: "unavailable" }, 503);
  }
};
