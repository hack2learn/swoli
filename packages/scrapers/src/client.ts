import type { BmltFormat } from "./formats.ts";
import type { BmltMeeting, BmltServer } from "./normalize.ts";

/** The BMLT Aggregator: a read-only root server holding a copy of every listed server's meetings, refreshed every 4 hours. */
const AGGREGATOR_URL = "https://aggregator.bmltenabled.org/main_server/";

const USER_AGENT = "SoberWayOfLife-importer/0.1 (+https://soberwayoflife.org)";

interface AggregatorRootServer {
  id: number;
  sourceId: number;
  name: string;
  url: string;
}

async function getJson(url: string, timeoutMs: number): Promise<unknown> {
  const response = await fetch(url, {
    headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

export async function fetchServerList(): Promise<BmltServer[]> {
  const data = await getJson(`${AGGREGATOR_URL}api/v1/rootservers`, 20_000);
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

export async function fetchServerMeetings(
  server: BmltServer,
): Promise<BmltMeeting[]> {
  // The aggregator answers one server per request; several at once can fail with HTTP 500.
  const data = await getJson(
    `${AGGREGATOR_URL}client_interface/json/?switcher=GetSearchResults&root_server_ids[]=${server.aggregatorId}`,
    90_000,
  );
  if (!Array.isArray(data)) throw new Error("Unexpected response");
  return data as BmltMeeting[];
}

/** The server's list of meeting types, used to turn its local letters into standard codes. */
export async function fetchServerFormats(
  server: BmltServer,
): Promise<BmltFormat[]> {
  const data = await getJson(
    `${AGGREGATOR_URL}client_interface/json/?switcher=GetFormats&root_server_ids[]=${server.aggregatorId}`,
    30_000,
  );
  if (!Array.isArray(data)) throw new Error("Unexpected formats response");
  return data as BmltFormat[];
}
