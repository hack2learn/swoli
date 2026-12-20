import { FELLOWSHIPS } from "@swoli/db";
import type { NormalizedMeeting } from "./normalize.ts";

/** The places the staging site is tested from. A sample keeps meetings near these, spread over all of them. */
export const TEST_CITIES: readonly {
  name: string;
  lat: number;
  lng: number;
}[] = [
  { name: "Berlin", lat: 52.52, lng: 13.405 },
  { name: "New York", lat: 40.7128, lng: -74.006 },
  { name: "Chicago", lat: 41.8781, lng: -87.6298 },
  { name: "Los Angeles", lat: 34.0522, lng: -118.2437 },
  { name: "Mexico City", lat: 19.4326, lng: -99.1332 },
  { name: "São Paulo", lat: -23.5505, lng: -46.6333 },
  { name: "London", lat: 51.5074, lng: -0.1278 },
  { name: "Sydney", lat: -33.8688, lng: 151.2093 },
  { name: "Seoul", lat: 37.5665, lng: 126.978 },
  // APAC
  { name: "Tokyo", lat: 35.6762, lng: 139.6503 },
  { name: "Bangkok", lat: 13.7563, lng: 100.5018 },
  { name: "Singapore", lat: 1.3521, lng: 103.8198 },
  { name: "Mumbai", lat: 19.076, lng: 72.8777 },
  { name: "Jakarta", lat: -6.2088, lng: 106.8456 },
  // Middle East & Africa
  { name: "Tel Aviv", lat: 32.0853, lng: 34.7818 },
  { name: "Dubai", lat: 25.2048, lng: 55.2708 },
  { name: "Lagos", lat: 6.5244, lng: 3.3792 },
  { name: "Cairo", lat: 30.0444, lng: 31.2357 },
  { name: "Johannesburg", lat: -26.2023, lng: 28.0436 },
];

/** Share of a sample that is online meetings. */
const ONLINE_SHARE = 0.2;

export interface Caps {
  /** Most meetings kept for each alcohol or narcotics fellowship. */
  main: number;
  /** Most meetings kept for every other fellowship. */
  other: number;
}

/**
 * Reads caps from text such as "50" and "25". Returns undefined unless both are positive whole numbers, so a
 * missing or mistyped setting means "no cap" rather than "cap at zero".
 */
export function parseCaps(main?: string, other?: string): Caps | undefined {
  if (!main || !other) return undefined;
  const m = Number(main);
  const o = Number(other);
  if (!Number.isInteger(m) || !Number.isInteger(o) || m < 1 || o < 1)
    return undefined;
  return { main: m, other: o };
}

/** The cap for a fellowship: the larger one for alcohol and narcotics, unless it covers everything. */
export function capFor(fellowship: string, caps: Caps): number {
  const f = FELLOWSHIPS.find((x) => x.slug === fellowship);
  if (!f || f.addictions.length >= 5) return caps.other;
  const major =
    f.addictions.includes("alcohol") || f.addictions.includes("narcotics");
  return major ? caps.main : caps.other;
}

export function distanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad;
  const dLng = (lng2 - lng1) * rad;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(a)));
}

/** A stable pseudo-random number for a text (FNV-1a), so the same online meetings are picked every run. */
export function stableHash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}

interface Candidate {
  row: NormalizedMeeting;
  score: number;
}

const byScore = (a: Candidate, b: Candidate) =>
  a.score - b.score ||
  (a.row.sourceId < b.row.sourceId
    ? -1
    : a.row.sourceId > b.row.sourceId
      ? 1
      : 0);

/** Keeps only the best `limit` candidates, tidying up now and then so memory stays small. */
class Best {
  private items: Candidate[] = [];

  constructor(private readonly limit: number) {}

  add(candidate: Candidate): void {
    this.items.push(candidate);
    if (this.items.length > this.limit * 4 + 16) this.trim();
  }

  private trim(): void {
    this.items.sort(byScore);
    this.items.length = Math.min(this.items.length, this.limit);
  }

  sorted(): NormalizedMeeting[] {
    this.trim();
    return this.items.map((c) => c.row);
  }
}

/**
 * Picks a small, useful test set for one fellowship without holding the rest in memory: about 80% in-person
 * meetings spread evenly over the test cities (nearest to each first) and about 20% online meetings.
 * If one kind runs short, the other fills the gap.
 */
export class Sampler {
  private readonly cities: Best[];
  private readonly online: Best;

  constructor(readonly cap: number) {
    this.cities = TEST_CITIES.map(() => new Best(cap));
    this.online = new Best(cap);
  }

  add(row: NormalizedMeeting): void {
    if (row.venue === "online") {
      this.online.add({
        row,
        score: stableHash(`${row.source}/${row.sourceId}`),
      });
      return;
    }
    if (row.latitude == null || row.longitude == null) return;

    let nearest = 0;
    let nearestKm = Infinity;
    TEST_CITIES.forEach((city, i) => {
      const km = distanceKm(row.latitude!, row.longitude!, city.lat, city.lng);
      if (km < nearestKm) {
        nearestKm = km;
        nearest = i;
      }
    });
    this.cities[nearest]!.add({ row, score: nearestKm });
  }

  selected(): NormalizedMeeting[] {
    const online = this.online.sorted();
    const perCity = this.cities.map((c) => c.sorted());
    const inPersonAvailable = perCity.reduce((n, c) => n + c.length, 0);

    // The online quota, or more if there are not enough in-person meetings to fill the rest.
    const wantOnline = Math.max(1, Math.round(this.cap * ONLINE_SHARE));
    const onlineCount = Math.min(
      online.length,
      Math.max(wantOnline, this.cap - inPersonAvailable),
    );
    const inPersonCount = Math.min(inPersonAvailable, this.cap - onlineCount);

    const picked: NormalizedMeeting[] = [];
    for (let round = 0; picked.length < inPersonCount; round++) {
      let any = false;
      for (const city of perCity) {
        const row = city[round];
        if (!row) continue;
        any = true;
        if (picked.length < inPersonCount) picked.push(row);
      }
      if (!any) break;
    }
    return [...picked, ...online.slice(0, onlineCount)];
  }
}

/** One sampler per fellowship, each with its own cap. */
export class SampleSet {
  private readonly samplers = new Map<string, Sampler>();

  constructor(private readonly caps: Caps) {}

  add(row: NormalizedMeeting): void {
    let sampler = this.samplers.get(row.fellowship);
    if (!sampler) {
      sampler = new Sampler(capFor(row.fellowship, this.caps));
      this.samplers.set(row.fellowship, sampler);
    }
    sampler.add(row);
  }

  selected(): NormalizedMeeting[] {
    return [...this.samplers.values()].flatMap((s) => s.selected());
  }
}
