import type { EventSource } from "./sources.ts";

const USER_AGENT = "SoberWayOfLife-importer/0.1 (+https://soberwayoflife.org)";
const DAYS_AHEAD = 180;
const LOOKBACK_DAYS = 10;
const MAX_PAGES = 10;

export interface TribeVenue {
  venue?: string;
  address?: string;
  /** An already complete address, used when the feed has no separate city/state/zip fields. */
  fullAddress?: string;
  city?: string;
  state?: string;
  stateprovince?: string;
  zip?: string;
  geo_lat?: number | string;
  geo_lng?: number | string;
}

export interface TribeEvent {
  id: number | string;
  title: string;
  url: string;
  /** "YYYY-MM-DD HH:mm:ss" in UTC. */
  utc_start_date: string;
  utc_end_date: string;
  timezone: string;
  all_day?: boolean;
  /** Plain HTML description, sometimes the only place an address appears. */
  description?: string;
  venue?: TribeVenue | TribeVenue[];
}

const day = (date: Date) => date.toISOString().slice(0, 10);

/** Every event of one site that is still running or starts within six months. */
export async function fetchTribeEvents(
  source: EventSource,
  now: Date,
  fetchImpl: typeof fetch = fetch,
): Promise<TribeEvent[]> {
  const until = new Date(now.getTime() + DAYS_AHEAD * 86_400_000);
  const since = new Date(now.getTime() - LOOKBACK_DAYS * 86_400_000);
  const first = new URL(`${source.baseUrl}/wp-json/tribe/events/v1/events`);
  first.searchParams.set("per_page", "50");
  first.searchParams.set("start_date", day(since));
  first.searchParams.set("end_date", day(until));

  const events: TribeEvent[] = [];
  let url: URL | null = first;
  for (let page = 0; url && page < MAX_PAGES; page++) {
    if (page > 0 && source.crawlDelayMs) {
      await new Promise((r) => setTimeout(r, source.crawlDelayMs));
    }
    const response: Response = await fetchImpl(url, {
      headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
      signal: AbortSignal.timeout(30_000),
    });
    if (!response.ok) throw new Error(`Events HTTP ${response.status}`);
    const body = (await response.json()) as {
      events?: TribeEvent[];
      next_rest_url?: string | null;
    };
    if (!Array.isArray(body.events)) {
      throw new Error("Unexpected events response");
    }
    events.push(...body.events);
    url = body.next_rest_url ? new URL(body.next_rest_url) : null;
    if (url && url.host !== first.host) {
      throw new Error("Events feed points to another host");
    }
  }
  return events;
}
