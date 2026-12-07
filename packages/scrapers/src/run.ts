import {
  fetchServerFormats,
  fetchServerList,
  fetchServerMeetings,
} from "./client.ts";
import { buildFormatIndex } from "./formats.ts";
import {
  normalizeBmltMeeting,
  type BmltServer,
  type NormalizedMeeting,
} from "./normalize.ts";
import {
  fetchFellowshipMeetings,
  type ReachoutOptions,
} from "./reachout/client.ts";
import { normalizeReachoutMeeting } from "./reachout/normalize.ts";
import { countBySource, removeStale, upsertMeetings } from "./store.ts";

export interface ImportResult {
  source: string;
  fetched?: number;
  stored?: number;
  removed?: number;
  skippedRemoval?: boolean;
  error?: string;
}

export type SourceName = "bmlt" | "reachout";

/** Fellowships read from Reachout. (Narcotics Anonymous comes straight from its own servers instead.) */
export const REACHOUT_FELLOWSHIPS = [
  "AL-ANON",
  "NAR-ANON",
  "GAM-ANON",
] as const;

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

async function importReachoutFellowship(
  code: string,
  options: ReachoutOptions,
  runStart: Date,
): Promise<ImportResult> {
  const raw = await fetchFellowshipMeetings(code, options);
  const rows = dedupe(
    raw
      .map(normalizeReachoutMeeting)
      .filter((r): r is NormalizedMeeting => r !== null),
  );
  return store(
    `reachout:${code.toLowerCase()}`,
    `Reachout: ${code}`,
    raw.length,
    rows,
    runStart,
  );
}

export interface ImportOptions {
  sources?: SourceName[];
  /** Reachout fellowship codes to read (defaults to all of REACHOUT_FELLOWSHIPS). */
  fellowships?: string[];
  reachoutApiKey?: string;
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

  if (sources.includes("bmlt")) {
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
    for (const code of options.fellowships ?? REACHOUT_FELLOWSHIPS) {
      await run(`Reachout: ${code}`, () =>
        importReachoutFellowship(code, reachout, runStart),
      );
    }
  }

  return {
    results,
    stored: results.reduce((sum, r) => sum + (r.stored ?? 0), 0),
    failed: results.filter((r) => r.error).length,
  };
}
