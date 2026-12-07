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
import { countBySource, removeStale, upsertMeetings } from "./store.ts";

export interface ServerResult {
  server: string;
  fetched?: number;
  stored?: number;
  removed?: number;
  skippedRemoval?: boolean;
  error?: string;
}

export function dedupe(rows: NormalizedMeeting[]): NormalizedMeeting[] {
  return [
    ...new Map(rows.map((r) => [`${r.source}/${r.sourceId}`, r])).values(),
  ];
}

/** A server that suddenly returns far fewer meetings is probably broken, so its old listings are kept. */
export function shouldRemoveStale(previous: number, stored: number): boolean {
  return previous < 20 || stored >= previous * 0.5;
}

async function importServer(
  server: BmltServer,
  runStart: Date,
): Promise<ServerResult> {
  // Without the server's type list the types would be wrong, so a server whose list cannot be read is
  // skipped this time and its existing listings are kept.
  const formatIndex = buildFormatIndex(await fetchServerFormats(server));
  const raw = await fetchServerMeetings(server);
  const rows = dedupe(
    raw
      .map((r) => normalizeBmltMeeting(r, server, formatIndex))
      .filter((r): r is NormalizedMeeting => r !== null),
  );
  const result: ServerResult = {
    server: server.name,
    fetched: raw.length,
    stored: rows.length,
  };

  // An empty or failed fetch must never wipe a region's meetings.
  if (rows.length === 0) {
    result.skippedRemoval = true;
    return result;
  }

  const source = `bmlt:${server.id}`;
  const previous = await countBySource(source);
  await upsertMeetings(rows);

  if (shouldRemoveStale(previous, rows.length)) {
    result.removed = await removeStale(source, runStart);
  } else {
    result.skippedRemoval = true;
  }
  return result;
}

/** Imports every BMLT region. A failing server is reported and skipped; the others still run. */
export async function importAll(): Promise<{
  servers: ServerResult[];
  stored: number;
  failed: number;
}> {
  const runStart = new Date();
  const servers = await fetchServerList();
  const results: ServerResult[] = [];

  for (const server of servers) {
    try {
      results.push(await importServer(server, runStart));
    } catch (error) {
      console.error(`Import failed for ${server.name}`, error);
      results.push({
        server: server.name,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  return {
    servers: results,
    stored: results.reduce((sum, r) => sum + (r.stored ?? 0), 0),
    failed: results.filter((r) => r.error).length,
  };
}
