const BASE = "https://medlineplus.gov";
const USER_AGENT =
  "SoberWayOfLife/1.0 (+https://soberwayoflife.org; health topic summaries, refreshed about once a week)";
const TIMEOUT_MS = 90_000;

/** The dates (newest first) of the topic files MedlinePlus lists on its XML page. */
export function topicFileDates(page: string): string[] {
  const dates = new Set<string>();
  // "mplus_topics_2026-12-08.xml", but not the zipped "mplus_topics_compressed_..." or the group files.
  for (const m of page.matchAll(/mplus_topics_(\d{4}-\d{2}-\d{2})\.xml/g))
    dates.add(m[1]!);
  return [...dates].sort().reverse();
}

async function get(url: string): Promise<Response> {
  return fetch(url, {
    headers: { "user-agent": USER_AGENT, accept: "text/xml,text/html,*/*" },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
}

/**
 * Downloads the most recent MedlinePlus health topic file (published Tuesday to Saturday). If the newest one
 * cannot be read, the one before it is tried.
 */
export async function fetchLatestTopics(): Promise<{
  xml: string;
  date: string;
}> {
  const page = await get(`${BASE}/xml.html`);
  if (!page.ok) throw new Error(`MedlinePlus XML page: HTTP ${page.status}`);
  const dates = topicFileDates(await page.text());
  if (dates.length === 0) throw new Error("MedlinePlus lists no topic file");

  let lastError = "no file";
  for (const date of dates.slice(0, 3)) {
    const res = await get(`${BASE}/xml/mplus_topics_${date}.xml`);
    if (!res.ok) {
      lastError = `HTTP ${res.status} for ${date}`;
      continue;
    }
    const xml = await res.text();
    // A real file is tens of megabytes; anything small is an error page, not data.
    if (xml.length < 1_000_000 || !xml.includes("<health-topics")) {
      lastError = `unexpected content for ${date}`;
      continue;
    }
    return { xml, date };
  }
  throw new Error(`Could not read a MedlinePlus topic file (${lastError})`);
}
