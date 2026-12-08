import {
  fetchServerFormats,
  fetchServerList,
  fetchServerMeetings,
} from "./client.ts";
import { REACHOUT_CODES } from "@swoli/db";
import { buildFormatIndex } from "./formats.ts";
import {
  normalizeBmltMeeting,
  type BmltServer,
  type NormalizedMeeting,
} from "./normalize.ts";
import {
  streamFellowshipMeetings,
  type ReachoutOptions,
} from "./reachout/client.ts";
import { normalizeReachoutMeeting } from "./reachout/normalize.ts";
import { importMedlinePlus } from "./medlineplus/import.ts";
import { SampleSet, type Caps } from "./sample.ts";
import { countBySource, removeStale, upsertMeetings } from "./store.ts";

export interface ImportResult {
  source: string;
  fetched?: number;
  stored?: number;
  removed?: number;
  skippedRemoval?: boolean;
  error?: string;
}

export type SourceName = "bmlt" | "reachout" | "medlineplus";

/** Without an API key Reachout allows 10 requests a minute, so only these small fellowships are read. */
export const FREE_TIER_FELLOWSHIPS = ["AL-ANON", "NAR-ANON", "GAM-ANON"];

/** A short reason for a failure. Database errors carry the whole query and its data, so only the database's own message is kept. */
export function failureReason(error: unknown): string {
  const cause = (error as { cause?: { message?: string } } | null)?.cause
    ?.message;
  const message =
    cause ?? (error instanceof Error ? error.message : String(error));
  return message.slice(0, 300);
}

export function dedupe(rows: NormalizedMeeting[]): NormalizedMeeting[] {
  return [
    ...new Map(rows.map((r) => [`${r.source}/${r.sourceId}`, r])).values(),
  ];
}

/** A source that suddenly returns far fewer meetings is probably broken, so its old listings are kept. */
export function shouldRemoveStale(previous: number, stored: number): boolean {
  return previous < 20 || stored >= previous * 0.5;
}

/** Stores one fully fetched source, then removes what it no longer lists. */
async function store(
  source: string,
  label: string,
  raw: number,
  rows: NormalizedMeeting[],
  runStart: Date,
): Promise<ImportResult> {
  const result: ImportResult = {
    source: label,
    fetched: raw,
    stored: rows.length,
  };

  // An empty or failed fetch must never wipe a region's meetings.
  if (rows.length === 0) {
    result.skippedRemoval = true;
    return result;
  }

  const previous = await countBySource(source);
  await upsertMeetings(rows);

  if (shouldRemoveStale(previous, rows.length)) {
    result.removed = await removeStale(source, runStart);
  } else {
    result.skippedRemoval = true;
  }
  return result;
}

async function importBmltServer(
  server: BmltServer,
  runStart: Date,
): Promise<ImportResult> {
  // Without the server's type list the types would be wrong, so a server whose list cannot be read is
  // skipped this time and its existing listings are kept.
  const formatIndex = buildFormatIndex(await fetchServerFormats(server));
  const raw = await fetchServerMeetings(server);
  const rows = dedupe(
    raw
      .map((r) => normalizeBmltMeeting(r, server, formatIndex))
      .filter((r): r is NormalizedMeeting => r !== null),
  );
  return store(`bmlt:${server.id}`, server.name, raw.length, rows, runStart);
}

/**
 * Reads one fellowship page by page and stores each page as it arrives, so even the biggest ones (AA has
 * hundreds of thousands of meetings) never sit in memory. What the fellowship no longer lists is removed
 * only after every page has been read without error.
 */
async function importReachoutFellowship(
  code: string,
  options: ReachoutOptions,
  runStart: Date,
): Promise<ImportResult> {
  const source = `reachout:${code.toLowerCase()}`;
  const previous = await countBySource(source);
  const seen = new Set<string>();
  let fetched = 0;

  for await (const page of streamFellowshipMeetings(code, options)) {
    fetched += page.length;
    const rows = dedupe(
      page
        .map(normalizeReachoutMeeting)
        .filter((r): r is NormalizedMeeting => r !== null),
    ).filter((r) => !seen.has(r.sourceId));
    for (const r of rows) seen.add(r.sourceId);
    if (rows.length) await upsertMeetings(rows);
  }

  const result: ImportResult = {
    source: `Reachout: ${code}`,
    fetched,
    stored: seen.size,
  };
  if (seen.size > 0 && shouldRemoveStale(previous, seen.size)) {
    result.removed = await removeStale(source, runStart);
  } else {
    result.skippedRemoval = true;
  }
  return result;
}

/**
 * Stores the chosen sample of one source, then removes everything else the source has. The usual safeguard
 * against a source suddenly shrinking does not apply: here shrinking is the point.
 */
async function storeSample(
  source: string,
  label: string,
  raw: number,
  rows: NormalizedMeeting[],
  runStart: Date,
): Promise<ImportResult> {
  const result: ImportResult = {
    source: label,
    fetched: raw,
    stored: rows.length,
  };
  // An empty fetch is more likely a broken source than an empty one.
  if (raw === 0) {
    result.skippedRemoval = true;
    return result;
  }
  if (rows.length) await upsertMeetings(dedupe(rows));
  result.removed = await removeStale(source, runStart);
  return result;
}

/** Like importReachoutFellowship, but keeps only a small sample of what the fellowship lists. */
async function sampleReachoutFellowship(
  code: string,
  options: ReachoutOptions,
  caps: Caps,
  runStart: Date,
): Promise<ImportResult> {
  const samples = new SampleSet(caps);
  let fetched = 0;
  for await (const page of streamFellowshipMeetings(code, options)) {
    fetched += page.length;
    for (const raw of page) {
      const row = normalizeReachoutMeeting(raw);
      if (row) samples.add(row);
    }
  }
  return storeSample(
    `reachout:${code.toLowerCase()}`,
    `Reachout: ${code}`,
    fetched,
    samples.selected(),
    runStart,
  );
}

/**
 * Like importBmltServer for all servers at once, with one sample for the whole fellowship (so the cap is not
 * applied once per server). A server that cannot be read keeps its existing listings.
 */
async function sampleBmltServers(
  caps: Caps,
  runStart: Date,
  deadline: number,
  results: ImportResult[],
): Promise<void> {
  const samples = new SampleSet(caps);
  const read: { server: BmltServer; fetched: number }[] = [];

  for (const server of await fetchServerList()) {
    if (Date.now() > deadline) break;
    try {
      const formatIndex = buildFormatIndex(await fetchServerFormats(server));
      const raw = await fetchServerMeetings(server);
      for (const r of raw) {
        const row = normalizeBmltMeeting(r, server, formatIndex);
        if (row) samples.add(row);
      }
      read.push({ server, fetched: raw.length });
    } catch (error) {
      console.error(
        `Import failed for ${server.name}`,
        error instanceof Error ? error.message : "unknown",
      );
      results.push({
        source: server.name,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  const chosen = samples.selected();
  for (const { server, fetched } of read) {
    const source = `bmlt:${server.id}`;
    try {
      results.push(
        await storeSample(
          source,
          server.name,
          fetched,
          chosen.filter((r) => r.source === source),
          runStart,
        ),
      );
    } catch (error) {
      console.error(
        `Import failed for ${server.name}`,
        error instanceof Error ? error.message : "unknown",
      );
      results.push({
        source: server.name,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }
}

export interface ImportOptions {
  sources?: SourceName[];
  /** Reachout fellowship codes to read. Defaults to every fellowship (with an API key) or the small ones (without). */
  fellowships?: string[];
  /** Reachout fellowship codes to leave out of this run. */
  skipFellowships?: string[];
  reachoutApiKey?: string;
  /** Keep only a small test sample of each fellowship (staging). Unset keeps everything. */
  caps?: Caps;
  /** Stop starting new work after this time (epoch milliseconds). */
  deadline: number;
}

/** Imports every source. A failing source is reported and skipped; the others still run. */
export async function importAll(
  options: ImportOptions,
): Promise<{ results: ImportResult[]; stored: number; failed: number }> {
  const runStart = new Date();
  const sources = options.sources ?? ["bmlt", "reachout"];
  const results: ImportResult[] = [];

  const run = async (label: string, work: () => Promise<ImportResult>) => {
    try {
      results.push(await work());
    } catch (error) {
      console.error(
        `Import failed for ${label}`,
        error instanceof Error ? error.message : "unknown",
      );
      results.push({
        source: label,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  };

  if (sources.includes("bmlt") && options.caps) {
    await sampleBmltServers(options.caps, runStart, options.deadline, results);
  } else if (sources.includes("bmlt")) {
    for (const server of await fetchServerList()) {
      if (Date.now() > options.deadline) break;
      await run(server.name, () => importBmltServer(server, runStart));
    }
  }

  if (sources.includes("reachout")) {
    const reachout: ReachoutOptions = {
      apiKey: options.reachoutApiKey || undefined,
      deadline: options.deadline,
    };
    const defaults = reachout.apiKey ? REACHOUT_CODES : FREE_TIER_FELLOWSHIPS;
    const skip = new Set(options.skipFellowships ?? []);
    for (const code of (options.fellowships ?? defaults).filter(
      (c) => !skip.has(c),
    )) {
      await run(`Reachout: ${code}`, () =>
        options.caps
          ? sampleReachoutFellowship(code, reachout, options.caps, runStart)
          : importReachoutFellowship(code, reachout, runStart),
      );
    }
  }

  // Health topics have their own, much slower schedule, so they are only read when asked for by name.
  if (sources.includes("medlineplus")) {
    await run("MedlinePlus", importMedlinePlus);
  }

  return {
    results,
    stored: results.reduce((sum, r) => sum + (r.stored ?? 0), 0),
    failed: results.filter((r) => r.error).length,
  };
}
