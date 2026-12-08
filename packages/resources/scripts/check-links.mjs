// Checks that every resource link still works. Run: pnpm --filter @swoli/resources check-links
//
// Some sites refuse automated requests (403, 429, 999 and the like). Those are reported as "blocked", not
// "broken": open them in a browser to be sure. A link that returns 404 or 410, or does not resolve, is broken.
import { RESOURCES } from "../src/index.ts";

const TIMEOUT_MS = 20_000;
const CONCURRENCY = 6;
const USER_AGENT =
  "Mozilla/5.0 (compatible; SoberWayOfLifeLinkCheck/1.0; +https://soberwayoflife.org)";

const urls = new Map();
for (const r of RESOURCES) {
  const list = urls.get(r.url) ?? [];
  list.push(r.id);
  urls.set(r.url, list);
  for (const c of r.contacts ?? []) {
    if (c.kind === "chat") {
      const l = urls.get(c.href) ?? [];
      l.push(`${r.id} (chat)`);
      urls.set(c.href, l);
    }
  }
}

async function check(url) {
  const attempt = async (method) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const res = await fetch(url, {
        method,
        redirect: "follow",
        signal: controller.signal,
        headers: { "user-agent": USER_AGENT, accept: "text/html,*/*" },
      });
      return { status: res.status, finalUrl: res.url };
    } finally {
      clearTimeout(timer);
    }
  };
  try {
    let res = await attempt("HEAD");
    // Plenty of servers answer HEAD badly; ask again with GET before giving up.
    if (res.status >= 400) res = await attempt("GET");
    return res;
  } catch (error) {
    return {
      status: 0,
      error: error?.cause?.code ?? error?.name ?? String(error),
    };
  }
}

const entries = [...urls.entries()];
const results = [];
let next = 0;
await Promise.all(
  Array.from({ length: CONCURRENCY }, async () => {
    while (next < entries.length) {
      const [url, ids] = entries[next++];
      results.push({ url, ids, ...(await check(url)) });
    }
  }),
);

const ok = results.filter((r) => r.status >= 200 && r.status < 400);
// Only a page that is gone, or a name that does not resolve, counts as broken. Other failures (a server that
// refuses scripts, resets the connection or is slow) need a human look.
const GONE = new Set(["ENOTFOUND", "ERR_NAME_NOT_RESOLVED"]);
const broken = results.filter(
  (r) => r.status === 404 || r.status === 410 || GONE.has(r.error),
);
const blocked = results.filter((r) => !ok.includes(r) && !broken.includes(r));

const line = (r) =>
  `  ${r.status || r.error}  ${r.url}\n        ${r.ids.join(", ")}`;
console.log(
  `${ok.length} fine, ${blocked.length} blocked or odd, ${broken.length} broken (of ${results.length})`,
);
if (blocked.length)
  console.log(
    "\nBlocked or odd (open in a browser):\n" + blocked.map(line).join("\n"),
  );
if (broken.length) console.log("\nBroken:\n" + broken.map(line).join("\n"));
const moved = ok.filter(
  (r) =>
    r.finalUrl &&
    new URL(r.finalUrl).origin +
      new URL(r.finalUrl).pathname.replace(/\/$/, "") !==
      new URL(r.url).origin + new URL(r.url).pathname.replace(/\/$/, ""),
);
if (moved.length)
  console.log(
    "\nRedirected (consider updating):\n" +
      moved.map((r) => `  ${r.url}\n    -> ${r.finalUrl}`).join("\n"),
  );
// Entries nobody has re-checked against their official source for half a year.
const STALE_DAYS = 180;
const stale = RESOURCES.filter(
  (r) => (Date.now() - Date.parse(r.verified)) / 86_400_000 > STALE_DAYS,
);
if (stale.length) {
  console.log(
    `\nNot re-verified in ${STALE_DAYS} days (check the numbers and text against the official page, then update "verified"):\n` +
      stale.map((r) => `  ${r.verified}  ${r.id}`).join("\n"),
  );
}
process.exit(broken.length || stale.length ? 1 : 0);
