import { gunzipSync } from "node:zlib";
import type { BmltFormat } from "./formats.ts";
import type { BmltMeeting, BmltServer } from "./normalize.ts";

/**
 * The BMLT Aggregator's daily export on its CDN. Non-NA consumers must use this, not the live API:
 * https://cdn.aws.bmlt.app/aggregator/tos.html
 */
const EXPORT_URL = "https://cdn.aws.bmlt.app/aggregator/";

const USER_AGENT = "swoli-scraper/1.0";

interface AggregatorRootServer {
  id: number;
  sourceId: number;
  name: string;
  url: string;
}

interface ExportManifest {
  files: { path: string; root_server_id?: number; stale?: boolean }[];
}

async function getExport(path: string): Promise<Buffer> {
  const response = await fetch(`${EXPORT_URL}${path}`, {
    headers: { "User-Agent": USER_AGENT },
    signal: AbortSignal.timeout(90_000),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return Buffer.from(await response.arrayBuffer());
}

export async function fetchServerList(): Promise<BmltServer[]> {
  const response = await fetch(`${EXPORT_URL}root_servers.json`, {
    headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const data: unknown = await response.json();
  if (!Array.isArray(data)) throw new Error("Server list is not an array");

  return data
    .filter(
      (s): s is AggregatorRootServer =>
        Number.isInteger(s?.id) &&
        Number.isInteger(s?.sourceId) &&
        typeof s?.name === "string" &&
        typeof s?.url === "string",
    )
    .map((s) => ({
      id: String(s.sourceId),
      aggregatorId: String(s.id),
      name: s.name,
      url: s.url.endsWith("/") ? s.url : `${s.url}/`,
    }));
}

let manifest: Promise<ExportManifest> | undefined;

/** The manifest says which root servers the export holds only as stale copies. */
function exportManifest(): Promise<ExportManifest> {
  manifest ??= getExport("manifest.json").then(
    (body) => JSON.parse(body.toString("utf8")) as ExportManifest,
  );
  return manifest;
}

export async function fetchServerMeetings(
  server: BmltServer,
): Promise<BmltMeeting[]> {
  const entry = (await exportManifest()).files.find(
    (f) => f.root_server_id === Number(server.aggregatorId),
  );
  if (!entry) throw new Error("Server not in export");
  // A stale copy is an old snapshot; failing the server keeps its meetings from being removed or shown as current.
  if (entry.stale) throw new Error("Server is stale in export");

  const lines = gunzipSync(await getExport(entry.path))
    .toString("utf8")
    .split("\n");
  return lines
    .filter((line) => line.trim() !== "")
    .map((line) => JSON.parse(line) as BmltMeeting);
}

/** The server's list of meeting types, used to turn its local letters into standard codes. */
export async function fetchServerFormats(
  server: BmltServer,
): Promise<BmltFormat[]> {
  const data = JSON.parse(
    gunzipSync(await getExport("formats.json.gz")).toString("utf8"),
  );
  if (!Array.isArray(data)) throw new Error("Unexpected formats file");
  return (data as (BmltFormat & { root_server_id?: number })[]).filter(
    (f) => f.root_server_id === Number(server.aggregatorId),
  );
}
