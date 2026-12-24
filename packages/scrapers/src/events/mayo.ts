import type { EventSource } from "./sources.ts";
import type { TribeEvent } from "./tribe.ts";

const USER_AGENT = "SoberWayOfLife-importer/0.1 (+https://soberwayoflife.org)";
const DAYS_AHEAD = 180;
const PER_PAGE = 100;
const MAX_PAGES = 10;

interface MayoEvent {
  id: number;
  link?: string;
  title?: { rendered?: string };
  meta?: {
    event_start_date?: string;
    event_end_date?: string;
    event_start_time?: string;
    event_end_time?: string;
    timezone?: string;
    location_name?: string;
    location_address?: string;
  };
}

const day = (date: Date) => date.toISOString().slice(0, 10);

/** A local wall-clock date and time in `timeZone`, written as a UTC string. */
function zonedToUtc(date: string, time: string, timeZone: string): string {
  const guessed = Date.parse(`${date}T${time}:00Z`);
  if (Number.isNaN(guessed)) return "";
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    })
      .formatToParts(new Date(guessed))
      .map((part) => [part.type, part.value]),
  );
  const localAsUtc = Date.UTC(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
    Number(parts.hour),
    Number(parts.minute),
    Number(parts.second),
  );
  const offset = localAsUtc - guessed;
  return new Date(guessed - offset)
    .toISOString()
    .slice(0, 19)
    .replace("T", " ");
}

function toTribeEvent(event: MayoEvent): TribeEvent | null {
  const meta = event.meta;
  const title = event.title?.rendered;
  if (
    !title ||
    !event.link ||
    !meta?.event_start_date ||
    !meta.event_end_date ||
    !meta.event_start_time ||
    !meta.event_end_time
  ) {
    return null;
  }
  const timezone = meta.timezone || "America/Chicago";
  return {
    id: event.id,
    title,
    url: event.link,
    utc_start_date: zonedToUtc(
      meta.event_start_date,
      meta.event_start_time,
      timezone,
    ),
    utc_end_date: zonedToUtc(
      meta.event_end_date,
      meta.event_end_time,
      timezone,
    ),
    timezone,
    venue: meta.location_address
      ? { venue: meta.location_name, fullAddress: meta.location_address }
      : [],
  };
}

/** Chicagoland NA's custom WordPress event post type, from today to six months ahead. */
export async function fetchMayoEvents(
  source: EventSource,
  now: Date,
  fetchImpl: typeof fetch = fetch,
): Promise<TribeEvent[]> {
  const until = new Date(now.getTime() + DAYS_AHEAD * 86_400_000);
  const fromDay = day(now);
  const untilDay = day(until);
  const events: TribeEvent[] = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    if (page > 1 && source.crawlDelayMs) {
      await new Promise((r) => setTimeout(r, source.crawlDelayMs));
    }
    const url = new URL(`${source.baseUrl}/wp-json/wp/v2/mayo_event`);
    url.searchParams.set("per_page", String(PER_PAGE));
    url.searchParams.set("page", String(page));
    url.searchParams.set("_fields", "id,link,title,meta");
    const response = await fetchImpl(url, {
      headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
      signal: AbortSignal.timeout(30_000),
    });
    if (response.status === 400 && page > 1) break;
    if (!response.ok) throw new Error(`Events HTTP ${response.status}`);
    const body: unknown = await response.json();
    if (!Array.isArray(body)) throw new Error("Unexpected events response");
    const batch = body as MayoEvent[];
    for (const item of batch) {
      const start = item.meta?.event_start_date;
      if (!start || start < fromDay || start > untilDay) continue;
      const mapped = toTribeEvent(item);
      if (mapped) events.push(mapped);
    }
    if (batch.length < PER_PAGE) break;
  }
  return events;
}
