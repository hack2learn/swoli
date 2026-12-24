import type { EventSource } from "./sources.ts";
import type { TribeEvent } from "./tribe.ts";

const USER_AGENT = "SoberWayOfLife-importer/0.1 (+https://soberwayoflife.org)";
const DAYS_AHEAD = 180;
const EVENTS_PAGE = "https://aaemass.org/events/";

interface AaemassEvent {
  id: string;
  title?: string;
  start?: string;
  end?: string;
  allDay?: boolean;
  location?: string;
  description?: string;
}

const utc = (value?: string) => {
  const date = new Date(value ?? "");
  return Number.isNaN(date.getTime())
    ? ""
    : date.toISOString().slice(0, 19).replace("T", " ");
};

function toTribeEvent(event: AaemassEvent): TribeEvent | null {
  if (!event.id || !event.title) return null;
  const start = utc(event.start);
  const end = utc(event.end);
  if (!start || !end) return null;
  return {
    id: event.id,
    title: event.title,
    url: EVENTS_PAGE,
    utc_start_date: start,
    utc_end_date: end,
    timezone: "America/New_York",
    all_day: event.allDay ?? false,
    description: event.description,
    venue: event.location ? [{ venue: "", fullAddress: event.location }] : [],
  };
}

/** Area 30 AA's custom upcoming-events endpoint; entries carry UTC start and end. */
export async function fetchAaemassEvents(
  source: EventSource,
  now: Date,
  fetchImpl: typeof fetch = fetch,
): Promise<TribeEvent[]> {
  const until = new Date(now.getTime() + DAYS_AHEAD * 86_400_000);
  const response = await fetchImpl(
    `${source.baseUrl}/wp-json/aa30-events/v1/upcoming`,
    {
      headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
      signal: AbortSignal.timeout(30_000),
    },
  );
  if (!response.ok) throw new Error(`Events HTTP ${response.status}`);
  const body: unknown = await response.json();
  if (!Array.isArray(body)) throw new Error("Unexpected events response");
  return (body as AaemassEvent[])
    .filter((event) => {
      const start = Date.parse(event.start ?? "");
      const end = Date.parse(event.end ?? "");
      return (
        !Number.isNaN(start) &&
        !Number.isNaN(end) &&
        end >= now.getTime() &&
        start <= until.getTime()
      );
    })
    .map(toTribeEvent)
    .filter((event): event is TribeEvent => event !== null);
}
