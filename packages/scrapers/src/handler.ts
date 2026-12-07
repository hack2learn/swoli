import { importAll, type SourceName } from "./run.ts";

interface ImportEvent {
  /** Which sources to refresh. Defaults to all. */
  sources?: SourceName[];
  /** Which Reachout fellowships to read (for example ["AL-ANON"]). Defaults to all. */
  fellowships?: string[];
  /** Reachout fellowships to leave out (for example ["AA"], which has its own scheduled run). */
  skip?: string[];
}

export async function handler(
  event: ImportEvent = {},
  context?: { getRemainingTimeInMillis(): number },
) {
  // Leave a minute at the end so a slow run stops cleanly instead of being cut off.
  const remaining = context?.getRemainingTimeInMillis() ?? 14 * 60_000;
  const summary = await importAll({
    sources: event.sources,
    fellowships: event.fellowships,
    skipFellowships: event.skip,
    reachoutApiKey: process.env.REACHOUT_API_KEY,
    deadline: Date.now() + Math.max(remaining - 60_000, 30_000),
  });
  console.log(
    JSON.stringify({ stored: summary.stored, failed: summary.failed }),
  );
  return summary;
}
