import { importAll } from "./run.ts";

export async function handler() {
  const summary = await importAll();
  console.log(
    JSON.stringify({ stored: summary.stored, failed: summary.failed }),
  );
  return summary;
}
