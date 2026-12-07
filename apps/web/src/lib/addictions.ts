import {
  ADDICTIONS,
  databaseConfigured,
  listAddictions,
  type Addiction,
} from "@swoli/db";

const TTL_MS = 5 * 60 * 1000;
let cache: { at: number; rows: Addiction[] } | undefined;

/** The addiction list comes from the database; local development without a database uses the built-in list. */
export async function getAddictions(): Promise<Addiction[]> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.rows;

  let rows: Addiction[];
  if (databaseConfigured()) {
    try {
      rows = await listAddictions();
    } catch (error) {
      console.error("Could not load addictions from the database", error);
      rows = cache?.rows ?? [...ADDICTIONS];
    }
  } else {
    rows = [...ADDICTIONS];
  }

  cache = { at: Date.now(), rows };
  return rows;
}
