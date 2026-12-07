import { asc } from "drizzle-orm";
import type { Addiction } from "./addictions.ts";
import { getDb } from "./client.ts";
import { addictions } from "./schema.ts";

export async function listAddictions(): Promise<Addiction[]> {
  return getDb().select().from(addictions).orderBy(asc(addictions.sortOrder));
}
