import { asc, gt } from "drizzle-orm";
import { getDb } from "./client.ts";
import { events } from "./schema.ts";

export type EventRow = typeof events.$inferSelect;

/** Imported events not yet ended, soonest first. */
export async function listUpcomingEvents(now: Date): Promise<EventRow[]> {
  return getDb()
    .select()
    .from(events)
    .where(gt(events.endsAt, now))
    .orderBy(asc(events.startsAt));
}
