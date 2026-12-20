import type { NormalizedMeeting } from "../normalize.ts";
import { fetchKoreaNaMeetings } from "./client.ts";
import { geocodeKoreanAddress } from "./geocode.ts";
import { normalizeKoreaNaMeeting } from "./normalize.ts";

/** Fetches the Korean NA list and geocodes its in-person addresses (all points are approximate). */
export async function loadKoreaNaMeetings(): Promise<{
  fetched: number;
  rows: NormalizedMeeting[];
}> {
  const raw = await fetchKoreaNaMeetings();
  const cache = new Map<
    string,
    { latitude: number; longitude: number } | null
  >();
  const rows: NormalizedMeeting[] = [];

  for (const meeting of raw) {
    const venue = meeting.format;
    let point: { latitude: number; longitude: number } | null = null;
    if (venue !== "online") {
      const address = {
        region: meeting.region,
        address: meeting.address,
        venue: meeting.venue,
      };
      const key = JSON.stringify([
        address.region,
        address.address,
        address.venue,
      ]);
      if (cache.has(key)) {
        point = cache.get(key) ?? null;
      } else {
        point = await geocodeKoreanAddress(address);
        cache.set(key, point);
      }
    }
    const row = normalizeKoreaNaMeeting(meeting, point);
    if (row) rows.push(row);
  }
  return { fetched: raw.length, rows };
}
