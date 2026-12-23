import { InvokeCommand, LambdaClient } from "@aws-sdk/client-lambda";
import { importAll, type ImportCursor, type SourceName } from "./run.ts";
import { parseCaps, type Caps } from "./sample.ts";

interface ImportEvent {
  /** Which sources to refresh. Defaults to meetings (bmlt, reachout, Korea AA and NA); "medlineplus" and "events" must be named. */
  sources?: SourceName[];
  /** Which Reachout fellowships to read (for example ["AL-ANON"]). Defaults to all. */
  fellowships?: string[];
  /** Reachout fellowships to leave out (for example ["AA"], which has its own scheduled run). */
  skip?: string[];
  /** Overrides the environment's caps for this run, for example {"main":50,"other":25}. */
  caps?: Caps;
  /** Where an earlier invocation of the same full import stopped. */
  resume?: ImportCursor;
  /** How many invocations came before this one in the same full import. */
  hop?: number;
}

/** A full import that still has work after this many invocations gives up, so a bug cannot loop forever. */
export const MAX_HOPS = 12;

export async function handler(
  event: ImportEvent = {},
  context?: { getRemainingTimeInMillis(): number },
) {
  const start = Date.now();
  const remaining = context?.getRemainingTimeInMillis() ?? 14 * 60_000;
  const summary = await importAll({
    sources: event.sources,
    fellowships: event.fellowships,
    skipFellowships: event.skip,
    reachoutApiKey: process.env.REACHOUT_API_KEY,
    // Staging keeps a small test sample of each fellowship; production sets nothing and keeps everything.
    caps:
      event.caps ??
      parseCaps(process.env.IMPORT_CAP_MAIN, process.env.IMPORT_CAP_OTHER),
    // Leave a minute at the end so a slow run stops cleanly instead of being cut off.
    deadline: start + Math.max(remaining - 60_000, 30_000),
    // A full import pauses well before that, at a safe point, and hands the rest to a new invocation.
    pauseAt: start + Math.max(remaining - 240_000, 30_000),
    resume: event.resume,
  });

  const hop = event.hop ?? 0;
  let failed = summary.failed;
  let continued = false;
  if (summary.next && hop + 1 < MAX_HOPS) {
    // If this fails it throws, and the importer's error alarm fires.
    await new LambdaClient({}).send(
      new InvokeCommand({
        FunctionName: process.env.AWS_LAMBDA_FUNCTION_NAME,
        InvocationType: "Event",
        Payload: new TextEncoder().encode(
          JSON.stringify({ resume: summary.next, hop: hop + 1 }),
        ),
      }),
    );
    continued = true;
  } else if (summary.next) {
    failed += 1;
    console.error(`Import gave up after ${MAX_HOPS} invocations`);
  }

  // Source names and counts only: nothing here is personal.
  console.log(
    JSON.stringify({
      stored: summary.stored,
      failed,
      hop,
      continued,
      results: summary.results,
    }),
  );
  return { ...summary, failed };
}
