import type { ReachoutMeeting } from "./types.ts";

export const REACHOUT_BASE = "https://reachout.kurtrasmussen.com/api/v1";
const USER_AGENT = "SoberWayOfLife-importer/0.1 (+https://soberwayoflife.org)";
const PAGE_SIZE = 1000;

export interface ReachoutOptions {
  /** A free API key raises the limit from 10 to 600 requests a minute. */
  apiKey?: string;
  /** Stop making requests after this time (epoch milliseconds). */
  deadline: number;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// One request at a time, spaced to stay inside the limit (10 a minute without a key).
let lastRequestAt = 0;

async function get(
  path: string,
  params: Record<string, string>,
  options: ReachoutOptions,
): Promise<{ data: unknown; next: string | null }> {
  const url = new URL(`${REACHOUT_BASE}${path}`);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  const spacing = options.apiKey ? 150 : 6500;

  for (let attempt = 0; attempt < 4; attempt++) {
    const wait = Math.max(0, lastRequestAt + spacing - Date.now());
    if (Date.now() + wait > options.deadline) throw new Error("Out of time");
    await sleep(wait);
    lastRequestAt = Date.now();

    const response = await fetch(url, {
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "application/json",
        ...(options.apiKey ? { "X-Api-Key": options.apiKey } : {}),
      },
      signal: AbortSignal.timeout(60_000),
    });

    if (response.status === 429) {
      const retryAfter = Number(response.headers.get("retry-after")) || 60;
      if (Date.now() + retryAfter * 1000 > options.deadline)
        throw new Error("Out of time");
      await sleep(retryAfter * 1000);
      continue;
    }
    if (!response.ok) throw new Error(`Reachout HTTP ${response.status}`);

    const body = (await response.json()) as {
      data?: unknown;
      meta?: { next_cursor?: string | null };
    };
    return { data: body.data, next: body.meta?.next_cursor ?? null };
  }
  throw new Error("Reachout is rate limiting us");
}

async function* pages(
  path: string,
  params: Record<string, string>,
  options: ReachoutOptions,
): AsyncGenerator<ReachoutMeeting[]> {
  let cursor: string | null = null;
  do {
    const { data, next } = await get(
      path,
      { ...params, limit: String(PAGE_SIZE), ...(cursor ? { cursor } : {}) },
      options,
    );
    if (!Array.isArray(data)) throw new Error("Unexpected Reachout response");
    yield data as ReachoutMeeting[];
    cursor = next;
  } while (cursor);
}

/** The countries a fellowship has listings in (from the list of sources Reachout reads). */
export async function fetchCountries(
  code: string,
  options: ReachoutOptions,
): Promise<string[]> {
  const { data } = await get("/sources", { fellowship: code }, options);
  if (!Array.isArray(data)) throw new Error("Unexpected sources response");
  const countries = new Set<string>();
  for (const s of data as { country?: string | null }[]) {
    if (s.country && /^[A-Z]{2}$/.test(s.country) && s.country !== "ZZ")
      countries.add(s.country);
  }
  return [...countries].sort();
}

/** Every meeting of one fellowship: each country's listings plus the online ones. Throws if any part fails. */
export async function fetchFellowshipMeetings(
  code: string,
  options: ReachoutOptions,
): Promise<ReachoutMeeting[]> {
  const all: ReachoutMeeting[] = [];
  for (const country of await fetchCountries(code, options)) {
    for await (const page of pages(
      "/meetings",
      { country, fellowship: code },
      options,
    ))
      all.push(...page);
  }
  for await (const page of pages(
    "/online",
    { fellowship: code, include_hybrid: "1" },
    options,
  ))
    all.push(...page);
  return all;
}
