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
  startPosition,
  streamFellowshipMeetings,
  type FellowshipPosition,
  type ReachoutOptions,
} from "./reachout/client.ts";
import { normalizeReachoutMeeting } from "./reachout/normalize.ts";
import { loadKoreaAaMeetings } from "./korea-aa/import.ts";
import { loadKoreaNaMeetings } from "./korea-na/import.ts";
import { loadIndiaNA, loadAustraliaNA, loadIranNA } from "./asia/import.ts";
import { importMedlinePlus } from "./medlineplus/import.ts";
import { importEvents } from "./events/import.ts";
import { EVENT_SOURCES } from "./events/sources.ts";
import { SampleSet, type Caps } from "./sample.ts";
import {
  countBySource,
  countSeenSince,
  removeStale,
  upsertMeetings,
} from "./store.ts";

export interface ImportResult {
  source: string;
  fetched?: number;
  stored?: number;
  removed?: number;
  skippedRemoval?: boolean;
  error?: string;
}

export type SourceName =
  | "bmlt"
  | "reachout"
  | "korea-aa"
  | "korea-na"
  | "india-na"
  | "australia-na"
  | "iran-na"
  | "medlineplus"
  | "events";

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

/** Progress inside a Reachout fellowship, kept between invocations of one run. */
export interface ReachoutProgress {
  /** How many listings the fellowship had before the run began. */
  previous: number;
  /** How many listings were read so far. */
  fetched: number;
  position: FellowshipPosition;
}

/**
 * Reads one fellowship page by page and stores each page as it arrives, so even the biggest ones (AA has
 * hundreds of thousands of meetings) never sit in memory. After `pauseAt` it stops at the next page boundary
 * and returns where it was, so a later invocation can carry on. What the fellowship no longer lists is
 * removed only after every page has been read without error.
 */
async function importReachoutFellowship(
  code: string,
  options: ReachoutOptions,
  runStart: Date,
  progress?: ReachoutProgress,
  pauseAt?: number,
): Promise<{ result: ImportResult } | { paused: ReachoutProgress }> {
  const source = `reachout:${code.toLowerCase()}`;
  const previous = progress?.previous ?? (await countBySource(source));
  let fetched = progress?.fetched ?? 0;
  const position = progress?.position ?? (await startPosition(code, options));
  // Only dedupes within this invocation; upserts are idempotent, so a repeat across invocations is harmless.
  const seen = new Set<string>();

  for await (const page of streamFellowshipMeetings(code, options, position)) {
    fetched += page.meetings.length;
    const rows = dedupe(
      page.meetings
        .map(normalizeReachoutMeeting)
        .filter((r): r is NormalizedMeeting => r !== null),
    ).filter((r) => !seen.has(r.sourceId));
    for (const r of rows) seen.add(r.sourceId);
    if (rows.length) await upsertMeetings(rows);
    if (pauseAt !== undefined && Date.now() > pauseAt && page.next) {
      return { paused: { previous, fetched, position: page.next } };
    }
  }

  const stored = await countSeenSince(source, runStart);
  const result: ImportResult = {
    source: `Reachout: ${code}`,
    fetched,
    stored,
  };
  if (stored > 0 && shouldRemoveStale(previous, stored)) {
    result.removed = await removeStale(source, runStart);
  } else {
    result.skippedRemoval = true;
  }
  return { result };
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
  for await (const page of streamFellowshipMeetings(
    code,
    options,
    await startPosition(code, options),
  )) {
    fetched += page.meetings.length;
    for (const raw of page.meetings) {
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

export type ImportUnit =
  | { kind: "bmlt"; server: BmltServer }
  | { kind: "reachout"; code: string }
  | { kind: "korea-aa" }
  | { kind: "korea-na" }
  | { kind: "india-na" }
  | { kind: "australia-na" }
  | { kind: "iran-na" }
  | { kind: "medlineplus" }
  | { kind: "events"; key: string };

/** Where a full import stopped, so the next invocation carries on. */
export interface ImportCursor {
  /** ISO time of the first invocation; stale removal uses it. */
  runStart: string;
  /** Remaining work; units[0] is the one in progress. */
  units: ImportUnit[];
  /** Progress inside units[0] when it is a Reachout fellowship. */
  reachout?: ReachoutProgress;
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
  /** Full imports stop at a safe point after this time (epoch ms) and return `next`. */
  pauseAt?: number;
  /** Carries on a full import where an earlier invocation stopped. `sources`, `fellowships` and `skipFellowships` are then ignored. */
  resume?: ImportCursor;
}

/** Imports every source. A failing source is reported and skipped; the others still run. */
export async function importAll(options: ImportOptions): Promise<{
  results: ImportResult[];
  stored: number;
  failed: number;
  next?: ImportCursor;
}> {
  const runStart = options.resume
    ? new Date(options.resume.runStart)
    : new Date();
  const sources = options.sources ?? [
    "bmlt",
    "reachout",
    "korea-aa",
    "korea-na",
    "india-na",
    "australia-na",
    "iran-na",
  ];
  const results: ImportResult[] = [];
  const reachout: ReachoutOptions = {
    apiKey: options.reachoutApiKey || undefined,
    deadline: options.deadline,
  };

  // The results are logged, so a failure keeps only a short reason (never a whole query and its data).
  const failure = (label: string, error: unknown): ImportResult => {
    const reason = failureReason(error);
    console.error(`Import failed for ${label}`, reason);
    return { source: label, error: reason };
  };
  const run = async (label: string, work: () => Promise<ImportResult>) => {
    try {
      results.push(await work());
    } catch (error) {
      results.push(failure(label, error));
    }
  };
  const summary = (next?: ImportCursor) => ({
    results,
    stored: results.reduce((sum, r) => sum + (r.stored ?? 0), 0),
    failed: results.filter((r) => r.error).length,
    ...(next ? { next } : {}),
  });

  const reachoutCodes = () => {
    const defaults = reachout.apiKey ? REACHOUT_CODES : FREE_TIER_FELLOWSHIPS;
    const skip = new Set(options.skipFellowships ?? []);
    return (options.fellowships ?? defaults).filter((c) => !skip.has(c));
  };

  const caps = options.caps;
  if (caps) {
    if (sources.includes("bmlt")) {
      await sampleBmltServers(caps, runStart, options.deadline, results);
    }
    if (sources.includes("reachout")) {
      for (const code of reachoutCodes()) {
        await run(`Reachout: ${code}`, () =>
          sampleReachoutFellowship(code, reachout, caps, runStart),
        );
      }
    }
    if (sources.includes("korea-aa")) {
      await run("A.A. Korea", async () => {
        const rows = dedupe(loadKoreaAaMeetings());
        const samples = new SampleSet(caps);
        for (const row of rows) samples.add(row);
        return storeSample(
          "korea-aa",
          "A.A. Korea",
          rows.length,
          samples.selected(),
          runStart,
        );
      });
    }
    if (sources.includes("korea-na")) {
      await run("Narcotics Anonymous Korea", async () => {
        const { fetched, rows } = await loadKoreaNaMeetings();
        const samples = new SampleSet(caps);
        for (const row of rows) samples.add(row);
        return storeSample(
          "korea-na",
          "Narcotics Anonymous Korea",
          fetched,
          samples.selected(),
          runStart,
        );
      });
    }
    if (sources.includes("india-na")) {
      await run("Narcotics Anonymous India", async () => {
        const { fetched, rows } = await loadIndiaNA();
        const samples = new SampleSet(caps);
        for (const row of rows) samples.add(row);
        return storeSample(
          "india-na",
          "Narcotics Anonymous India",
          fetched,
          samples.selected(),
          runStart,
        );
      });
    }
    if (sources.includes("australia-na")) {
      await run("Narcotics Anonymous Australia", async () => {
        const { fetched, rows } = await loadAustraliaNA();
        const samples = new SampleSet(caps);
        for (const row of rows) samples.add(row);
        return storeSample(
          "australia-na",
          "Narcotics Anonymous Australia",
          fetched,
          samples.selected(),
          runStart,
        );
      });
    }
    if (sources.includes("iran-na")) {
      await run("Narcotics Anonymous Iran", async () => {
        const { fetched, rows } = await loadIranNA();
        const samples = new SampleSet(caps);
        for (const row of rows) samples.add(row);
        return storeSample(
          "iran-na",
          "Narcotics Anonymous Iran",
          fetched,
          samples.selected(),
          runStart,
        );
      });
    }
    // Health topics have their own, much slower schedule, so they are only read when asked for by name.
    if (sources.includes("medlineplus")) {
      await run("MedlinePlus", importMedlinePlus);
    }
    // Events too: they have their own weekly schedule.
    if (sources.includes("events")) {
      for (const source of EVENT_SOURCES) {
        await run(source.organization, () => importEvents(source));
      }
    }
    return summary();
  }

  // A full import is a list of units worked through in order. Each invocation finishes at least one unit
  // (or one Reachout page) before it may pause, so a chain of invocations always makes progress.
  let units: ImportUnit[];
  let progress: ReachoutProgress | undefined;
  if (options.resume) {
    units = options.resume.units;
    progress = options.resume.reachout;
  } else {
    units = [];
    if (sources.includes("bmlt")) {
      for (const server of await fetchServerList()) {
        units.push({ kind: "bmlt", server });
      }
    }
    if (sources.includes("reachout")) {
      for (const code of reachoutCodes())
        units.push({ kind: "reachout", code });
    }
    if (sources.includes("korea-aa")) units.push({ kind: "korea-aa" });
    if (sources.includes("korea-na")) units.push({ kind: "korea-na" });
    if (sources.includes("india-na")) units.push({ kind: "india-na" });
    if (sources.includes("australia-na")) units.push({ kind: "australia-na" });
    if (sources.includes("iran-na")) units.push({ kind: "iran-na" });
    // Health topics have their own, much slower schedule, so they are only read when asked for by name.
    if (sources.includes("medlineplus")) units.push({ kind: "medlineplus" });
    if (sources.includes("events")) {
      for (const { key } of EVENT_SOURCES) {
        units.push({ kind: "events", key });
      }
    }
  }

  let didWork = false;
  while (units.length) {
    if (
      didWork &&
      options.pauseAt !== undefined &&
      Date.now() > options.pauseAt
    ) {
      return summary({ runStart: runStart.toISOString(), units });
    }
    if (Date.now() > options.deadline) break;

    const unit = units[0]!;
    if (unit.kind === "bmlt") {
      await run(unit.server.name, () =>
        importBmltServer(unit.server, runStart),
      );
    } else if (unit.kind === "korea-aa") {
      await run("A.A. Korea", async () => {
        const rows = dedupe(loadKoreaAaMeetings());
        return store("korea-aa", "A.A. Korea", rows.length, rows, runStart);
      });
    } else if (unit.kind === "korea-na") {
      await run("Narcotics Anonymous Korea", async () => {
        const { fetched, rows } = await loadKoreaNaMeetings();
        return store(
          "korea-na",
          "Narcotics Anonymous Korea",
          fetched,
          dedupe(rows),
          runStart,
        );
      });
    } else if (unit.kind === "india-na") {
      await run("Narcotics Anonymous India", async () => {
        const { fetched, rows } = await loadIndiaNA();
        return store(
          "india-na",
          "Narcotics Anonymous India",
          fetched,
          dedupe(rows),
          runStart,
        );
      });
    } else if (unit.kind === "australia-na") {
      await run("Narcotics Anonymous Australia", async () => {
        const { fetched, rows } = await loadAustraliaNA();
        return store(
          "australia-na",
          "Narcotics Anonymous Australia",
          fetched,
          dedupe(rows),
          runStart,
        );
      });
    } else if (unit.kind === "iran-na") {
      await run("Narcotics Anonymous Iran", async () => {
        const { fetched, rows } = await loadIranNA();
        return store(
          "iran-na",
          "Narcotics Anonymous Iran",
          fetched,
          dedupe(rows),
          runStart,
        );
      });
    } else if (unit.kind === "medlineplus") {
      await run("MedlinePlus", importMedlinePlus);
    } else if (unit.kind === "events") {
      const source = EVENT_SOURCES.find((s) => s.key === unit.key);
      if (source) {
        await run(source.organization, () => importEvents(source));
      }
    } else {
      const label = `Reachout: ${unit.code}`;
      try {
        const outcome = await importReachoutFellowship(
          unit.code,
          reachout,
          runStart,
          progress,
          options.pauseAt,
        );
        if ("paused" in outcome) {
          return summary({
            runStart: runStart.toISOString(),
            units,
            reachout: outcome.paused,
          });
        }
        results.push(outcome.result);
      } catch (error) {
        results.push(failure(label, error));
      }
    }
    units = units.slice(1);
    progress = undefined;
    didWork = true;
  }

  return summary();
}
