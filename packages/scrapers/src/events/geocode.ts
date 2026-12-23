const USER_AGENT = "SoberWayOfLife-importer/0.1 (+https://soberwayoflife.org)";
const NOMINATIM = "https://nominatim.openstreetmap.org/search";
// Nominatim allows one request a second for this kind of occasional lookup.
const SPACING_MS = 1100;

export interface Point {
  latitude: number;
  longitude: number;
}

let lastRequestAt = 0;

/** The point of a street address; null when nothing matches. */
export async function geocodeAddress(
  address: string,
  countryCode: string,
  fetchImpl: typeof fetch = fetch,
): Promise<Point | null> {
  const wait = lastRequestAt + SPACING_MS - Date.now();
  if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
  lastRequestAt = Date.now();

  const url = new URL(NOMINATIM);
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("limit", "1");
  url.searchParams.set("countrycodes", countryCode);
  url.searchParams.set("q", address);
  const response = await fetchImpl(url, {
    headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) throw new Error(`Nominatim HTTP ${response.status}`);
  const results = (await response.json()) as { lat?: string; lon?: string }[];
  if (!Array.isArray(results)) throw new Error("Unexpected Nominatim response");
  const latitude = Number(results[0]?.lat);
  const longitude = Number(results[0]?.lon);
  return Number.isFinite(latitude) && Number.isFinite(longitude)
    ? { latitude, longitude }
    : null;
}
