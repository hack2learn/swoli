// Refreshes the committed A.A. Korea snapshots from the public aakorea.org pages.
// Run with: pnpm --filter @swoli/scrapers refresh:korea-aa
import { readFile, writeFile } from "node:fs/promises";
import { parseOfflinePage, parseOnlinePage } from "../src/korea-aa/parse.ts";

const OUT = new URL("../data/korea-aa.json", import.meta.url);
const OFFLINE_URL = "https://www.aakorea.org/meetings/nationwide";
const ONLINE_URL = "https://www.aakorea.org/meetings/online";

async function reader(url, html = false) {
  const response = await fetch(`https://r.jina.ai/${url}`, {
    headers: html ? { "X-Return-Format": "html" } : {},
  });
  if (!response.ok) {
    throw new Error(`Reader failed for ${url}: ${response.status}`);
  }
  return response.text();
}

const existing = JSON.parse(await readFile(OUT, "utf8"));
const offline = parseOfflinePage(await reader(OFFLINE_URL, true));
const online = parseOnlinePage(await reader(ONLINE_URL));
// Keep the hand-maintained English listings as they are.
const snapshot = {
  offline,
  online,
  english: existing.english ?? [],
};
await writeFile(OUT, JSON.stringify(snapshot, null, 2) + "\n");
console.log(
  `Wrote ${offline.length} offline, ${online.length} online and ${snapshot.english.length} English meetings`,
);
