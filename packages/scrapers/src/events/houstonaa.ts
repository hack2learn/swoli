import type { EventSource } from "./sources.ts";
import type { TribeEvent } from "./tribe.ts";
import { fetchTribeEvents } from "./tribe.ts";

const USER_AGENT = "SoberWayOfLife-importer/0.1 (+https://soberwayoflife.org)";

/** Fetches events from Houston AA using the Tribe Events API.
 *  Falls back to fetching the calendar page when the standard API is unavailable.
 */
export async function fetchHoustonAAEvents(
  source: EventSource,
  now: Date,
  fetchImpl: typeof fetch = fetch,
): Promise<TribeEvent[]> {
  // Try the standard Tribe Events API first
  try {
    const events = await fetchTribeEvents(source, now, fetchImpl);
    if (events.length > 0) return events;
  } catch {
    // API unavailable or no events, fall through to calendar page fetch
    console.info(
      `Tribe Events API unavailable for ${source.organization}, trying calendar page`,
    );
  }

  // Fall back to fetching the calendar page
  const calendarResponse = await fetchImpl(
    `${source.baseUrl}/calendar/houston-intergroup-calendar/`,
    {
      headers: { "User-Agent": USER_AGENT, Accept: "text/html" },
      signal: AbortSignal.timeout(30_000),
    },
  );

  if (!calendarResponse.ok) {
    console.info(
      `Calendar page unavailable for ${source.organization}: ${calendarResponse.status}`,
    );
    return [];
  }

  // TODO: Parse the Divi-powered WordPress calendar HTML to extract events
  // The calendar uses custom post types and Divi modules, making HTML parsing complex
  // For now, return empty - the structure is in place for future HTML parser development
  return [];
}
