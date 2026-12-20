import {
  searchMeetingPlaces,
  searchMeetingPoints,
  searchMeetings,
  type MeetingPoint,
  type MeetingSearch,
  type MeetingSummary,
} from "@swoli/db";
import { TtlCache } from "./cache.ts";

// Short, so a newly imported meeting shows up quickly, but long enough that paging back and forth, refreshing
// and shared links do not hit the database each time. The key is the filters (with the place already rounded
// to about 1 km), kept only in memory.
const TTL_MS = 60 * 1000;
const pages = new TtlCache<{ meetings: MeetingSummary[]; total: number }>(
  TTL_MS,
  300,
);
const points = new TtlCache<MeetingPoint[]>(TTL_MS, 100);

export function cachedSearchMeetings(search: MeetingSearch) {
  // Cache key excludes 'now' (which changes every minute) to allow cache hits for identical searches
  // Favorites are per person, so a search for a signed-in user never goes through the shared cache.
  if (search.userId) return searchMeetings(search);
  const { now, ...cacheKey } = search;
  void now;
  return pages.getOrLoad(JSON.stringify(cacheKey), () =>
    searchMeetings(search),
  );
}

export function cachedSearchPoints(search: MeetingSearch, max?: number) {
  // The map ignores paging and ordering by language, so those do not split the cache.
  const { limit, offset, ...filters } = search;
  void limit;
  void offset;
  return points.getOrLoad(JSON.stringify([filters, max]), () =>
    searchMeetingPoints(filters, max),
  );
}

// The world map's places change only when the importer runs, so they can be kept longer.
const places = new TtlCache<[number, number, number, number][]>(
  10 * 60 * 1000,
  50,
);

export function cachedSearchPlaces(search: MeetingSearch) {
  const { limit, offset, now, ...filters } = search;
  void limit;
  void offset;
  void now;
  return places.getOrLoad(JSON.stringify(filters), () =>
    searchMeetingPlaces(filters),
  );
}
