import type { GeocodedPoint } from "./normalize.ts";

const USER_AGENT = "SoberWayOfLife-importer/0.1 (+https://soberwayoflife.org)";
const NOMINATIM = "https://nominatim.openstreetmap.org/search";
// Nominatim allows one request a second for this kind of occasional lookup.
const DEFAULT_SPACING_MS = 1100;

export interface GeocodeOptions {
  fetchImpl?: typeof fetch;
  spacingMs?: number;
}

export interface KoreanAddress {
  region?: string | null;
  address?: string | null;
  venue?: string | null;
}

let lastRequestAt = 0;

function withRegion(value: string, region: string | null): string {
  if (!region) return value;
  return value.startsWith(region) ? value : `${region} ${value}`;
}

function roadAddress(primary: string): string | null {
  const tokens = primary.split(/\s+/);
  let end = -1;
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i]!;
    if (/^[가-힣][가-힣\d]*(?:로|길)$/.test(token)) {
      end = i + 1;
      break;
    }
  }
  if (end < 0) return null;
  while (end < tokens.length && /^\d+(?:-\d+)?(?:번?길)?$/.test(tokens[end]!)) {
    end++;
  }
  return tokens.slice(0, end).join(" ");
}

function districtOf(primary: string): string | null {
  const tokens = primary.split(/\s+/);
  const gu = tokens.find((t) => /(구|군)$/.test(t));
  if (gu) return gu;
  const city = tokens.find(
    (t) => /시$/.test(t) && !/^(서울|부산|인천|대구|광주|대전|울산)시$/.test(t),
  );
  if (city) return city;
  return primary.match(/[가-힣]{2,}(?:구|군)/)?.[0] ?? null;
}

/** The searches to try for one Korean address, from most to least precise. */
export function koreanAddressQueries(raw: KoreanAddress): string[] {
  const clean = (raw.address ?? "")
    .replace(/\([^)]*\)/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const primary = clean.split(",")[0]?.trim() ?? "";
  const region = raw.region?.trim() || null;
  const queries: string[] = [];
  const add = (value: string | null) => {
    const q = value?.trim();
    if (q && !queries.includes(q)) queries.push(q);
  };

  if (primary) {
    const road = roadAddress(primary);
    if (road) add(withRegion(road, region));
    add(withRegion(primary, region));
  }
  if (raw.venue?.trim()) add(withRegion(raw.venue.trim(), region));
  if (primary) {
    const district = districtOf(primary);
    if (district) add(withRegion(district, region));
  }
  if (region) add(region);
  return queries;
}

function inKorea(lat: number, lng: number): boolean {
  return lat >= 33 && lat <= 39 && lng >= 124 && lng <= 132;
}

async function search(
  query: string,
  options: GeocodeOptions,
): Promise<GeocodedPoint | null> {
  const spacing = options.spacingMs ?? DEFAULT_SPACING_MS;
  if (spacing > 0) {
    const wait = lastRequestAt + spacing - Date.now();
    if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
  }
  lastRequestAt = Date.now();

  const url = new URL(NOMINATIM);
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("limit", "1");
  url.searchParams.set("countrycodes", "kr");
  url.searchParams.set("accept-language", "ko");
  url.searchParams.set("q", query);
  const response = await (options.fetchImpl ?? fetch)(url, {
    headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) throw new Error(`Nominatim HTTP ${response.status}`);
  const results = (await response.json()) as { lat?: string; lon?: string }[];
  if (!Array.isArray(results)) throw new Error("Unexpected Nominatim response");
  const first = results[0];
  if (!first) return null;
  const latitude = Number(first.lat);
  const longitude = Number(first.lon);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  return inKorea(latitude, longitude) ? { latitude, longitude } : null;
}

/** Finds an approximate point for a Korean street address; null when nothing suitable matches. */
export async function geocodeKoreanAddress(
  raw: KoreanAddress,
  options: GeocodeOptions = {},
): Promise<GeocodedPoint | null> {
  for (const query of koreanAddressQueries(raw)) {
    const point = await search(query, options);
    if (point) return point;
  }
  return null;
}
