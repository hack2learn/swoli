import type { APIRoute } from "astro";
import { databaseConfigured, describeDbError } from "@swoli/db";
import { isLocale } from "../../i18n/locales.ts";
import { visitorLanguages } from "../../lib/format.ts";
import { cachedSearchPlaces } from "../../lib/meeting-search.ts";
import { parseFinderQuery, toSearch } from "../../lib/meeting-query.ts";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json",
      "cache-control": status === 200 ? "private, max-age=600" : "no-store",
    },
  });

/** Every in-person place with meetings for the world map, as [lng, lat, meetings, one meeting's id]. */
export const GET: APIRoute = async ({ url, request, locals }) => {
  const ui = url.searchParams.get("ui");
  const locale = isLocale(ui) ? ui : locals.locale;
  if (!databaseConfigured()) return json([], 503);
  try {
    const query = parseFinderQuery(url.searchParams);
    // The whole world, whatever place the finder had.
    query.lat = query.lng = null;
    const visitor = [
      ...visitorLanguages(request.headers.get("accept-language"), locale),
    ];
    // The app names its topic; the website's comes from the cookie.
    const topic = url.searchParams.get("topic");
    const addiction =
      topic && /^[a-z-]{1,40}$/.test(topic) ? topic : locals.addiction;
    return json(await cachedSearchPlaces(toSearch(query, addiction, visitor)));
  } catch (error) {
    console.error("Map places failed", describeDbError(error));
    return json([], 503);
  }
};
