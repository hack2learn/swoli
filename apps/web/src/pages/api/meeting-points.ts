import type { APIRoute } from "astro";
import { databaseConfigured, describeDbError } from "@swoli/db";
import { isLocale } from "../../i18n/locales.ts";
import { formatTime, visitorLanguages, weekdayName } from "../../lib/format.ts";
import { cachedSearchPoints } from "../../lib/meeting-search.ts";
import { parseFinderQuery, toSearch } from "../../lib/meeting-query.ts";
import { localePath } from "../../i18n/index.ts";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json",
      // The browser may reuse it for a minute (paging, going back); it is never shared between visitors.
      "cache-control": status === 200 ? "private, max-age=60" : "no-store",
    },
  });

/**
 * The pins for the finder's map, for the same filters as the results list. They load after the page so the
 * list does not wait for them.
 */
export const GET: APIRoute = async ({ url, request, locals }) => {
  // "ui" is the site language. ("lang" is the finder's own language filter.)
  const ui = url.searchParams.get("ui");
  const locale = isLocale(ui) ? ui : locals.locale;
  const query = parseFinderQuery(url.searchParams);
  if (query.lat == null || query.venue === "online") return json([]);
  if (!databaseConfigured()) return json([], 503);

  try {
    const visitor = [
      ...visitorLanguages(request.headers.get("accept-language"), locale),
    ];
    const rows = await cachedSearchPoints(
      toSearch(query, locals.addiction, visitor),
    );
    return json(
      rows.map((m) => ({
        id: m.id,
        name: m.name,
        lng: m.longitude,
        lat: m.latitude,
        when: `${weekdayName(locale, m.weekday)}, ${formatTime(locale, m.startTime)}`,
        href: localePath(locale, `/meetings/${m.id}`),
      })),
    );
  } catch (error) {
    console.error("Map points failed", describeDbError(error));
    return json([], 503);
  }
};
