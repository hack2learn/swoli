import {
  fetchServerFormats,
  fetchServerList,
  fetchServerMeetings,
} from "../client.ts";
import { buildFormatIndex } from "../formats.ts";
import { normalizeBmltMeeting, type NormalizedMeeting } from "../normalize.ts";

export interface AsiaImportResult {
  fetched: number;
  rows: NormalizedMeeting[];
}

/** Load NA meetings from a BMLT server by name pattern. */
export async function loadBmltByName(
  pattern: RegExp,
): Promise<AsiaImportResult> {
  const servers = await fetchServerList();
  const matched = servers.filter((s) => pattern.test(s.name));

  const rows: NormalizedMeeting[] = [];
  for (const server of matched) {
    try {
      const formatIndex = buildFormatIndex(await fetchServerFormats(server));
      const raw = await fetchServerMeetings(server);
      rows.push(
        ...raw
          .map((r) => normalizeBmltMeeting(r, server, formatIndex))
          .filter((r): r is NormalizedMeeting => r !== null),
      );
    } catch (error) {
      console.error(
        `Skipped ${server.name}:`,
        error instanceof Error ? error.message : "unknown",
      );
    }
  }

  return { fetched: rows.length, rows };
}

export async function loadIndiaNA(): Promise<AsiaImportResult> {
  return loadBmltByName(/^NA India/i);
}

export async function loadAustraliaNA(): Promise<AsiaImportResult> {
  return loadBmltByName(/^NA Australia/i);
}

export async function loadIranNA(): Promise<AsiaImportResult> {
  return loadBmltByName(/^Iran Region/i);
}
