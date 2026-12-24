import type { ImportResult } from "../run.ts";
import {
  removeStaleEvents,
  storedEventPoints,
  upsertEvents,
} from "../store.ts";
import { fetchAaemassEvents } from "./aaemass.ts";
import { geocodeAddress, type Point } from "./geocode.ts";
import { normalizeEvent, type NormalizedEvent } from "./normalize.ts";
import type { EventSource } from "./sources.ts";
import { fetchHoustonAAEvents } from "./houstonaa.ts";
import { fetchMayoEvents } from "./mayo.ts";
import { fetchTribeEvents } from "./tribe.ts";

/** Fills in missing coordinates, asking the geocoder only for addresses never seen before. */
async function locate(
  rows: NormalizedEvent[],
  source: EventSource,
): Promise<void> {
  const known = new Map<string, Point | null>(
    await storedEventPoints(source.key),
  );
  for (const row of rows) {
    if (row.latitude != null || !row.address) continue;
    let point = known.get(row.address);
    if (point === undefined) {
      try {
        point = await geocodeAddress(row.address, source.countryCode);
      } catch (error) {
        console.error(
          `Geocoding failed for ${source.organization}`,
          error instanceof Error ? error.message : "unknown",
        );
        point = null;
      }
      known.set(row.address, point);
    }
    row.latitude = point?.latitude ?? null;
    row.longitude = point?.longitude ?? null;
  }
}

/** Replaces one feed's stored events with what it lists now. */
export async function importEvents(source: EventSource): Promise<ImportResult> {
  const runStart = new Date();
  const raw = await (source.feed === "mayo"
    ? fetchMayoEvents(source, runStart)
    : source.feed === "aaemass"
      ? fetchAaemassEvents(source, runStart)
      : source.feed === "houstonaa"
        ? fetchHoustonAAEvents(source, runStart)
        : fetchTribeEvents(source, runStart));
  const result: ImportResult = {
    source: source.organization,
    fetched: raw.length,
    stored: 0,
  };
  // An empty feed is more likely a broken one than a calendar with nothing in six months.
  if (raw.length === 0) return { ...result, skippedRemoval: true };

  const rows = raw
    .map((r) => normalizeEvent(r, source))
    .filter((r): r is NormalizedEvent => r !== null && r.endsAt > runStart);
  await locate(rows, source);
  await upsertEvents(rows);
  result.stored = rows.length;
  result.removed = await removeStaleEvents(source.key, runStart);
  return result;
}
