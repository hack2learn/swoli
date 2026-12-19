import type { BmltFormat } from "./formats.ts";
import type { BmltMeeting, BmltServer } from "./normalize.ts";

export const SERVER_LIST_URL =
  "https://raw.githubusercontent.com/bmlt-enabled/aggregator/refs/heads/main/serverList.json";

const USER_AGENT = "SoberWayOfLife-importer/0.1 (+https://soberwayoflife.org)";

/**
 * Servers left out of the import, by id in the server list. Canadian Assembly (canaacna.org) drops
 * connections from prod's addresses, so it failed every run; it stays out until its admin allowlists us.
 */
const SKIPPED_SERVERS: Record<string, string> = { "145": "Canadian Assembly" };

/**
 * Server addresses come from a public list. Only plain https hostnames are fetched, so a bad entry
 * cannot point the importer at something inside the network.
 */
export function isSafeServerUrl(value: string): boolean {
  try {
    const url = new URL(value);
    const host = url.hostname;
    return (
      url.protocol === "https:" &&
      host.includes(".") &&
      !/^[\d.]+$/.test(host) &&
      !host.includes(":") &&
      !host.endsWith(".local") &&
      !host.endsWith(".internal")
    );
  } catch {
    return false;
  }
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
  const data = await getJson(SERVER_LIST_URL, 20_000);
  if (!Array.isArray(data)) throw new Error("Server list is not an array");

  return data
    .filter(
      (s): s is BmltServer =>
        typeof s?.id === "string" &&
        typeof s?.name === "string" &&
        typeof s?.url === "string" &&
        isSafeServerUrl(s.url) &&
        !Object.hasOwn(SKIPPED_SERVERS, s.id),
    )
    .map((s) => ({
      id: s.id,
      name: s.name,
      url: s.url.endsWith("/") ? s.url : `${s.url}/`,
    }));
}

export async function fetchServerMeetings(
  server: BmltServer,
): Promise<BmltMeeting[]> {
  const data = await getJson(
    `${server.url}client_interface/json/?switcher=GetSearchResults`,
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
    `${server.url}client_interface/json/?switcher=GetFormats`,
    30_000,
  );
  if (!Array.isArray(data)) throw new Error("Unexpected formats response");
  return data as BmltFormat[];
}
