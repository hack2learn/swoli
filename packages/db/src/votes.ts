import { sql } from "drizzle-orm";
import { getDb } from "./client.ts";

export interface VoteState {
  /** Up votes minus down votes. */
  votes: number;
  /** The signed-in user's vote after the change: 1, -1, or 0. */
  myVote: number;
}

type Row = Record<string, unknown>;

/**
 * The vote that results from asking for `requested` when the user currently has `current`.
 * Asking for the direction already set (or for 0) clears the vote.
 */
export function nextVote(current: number, requested: number): number {
  return requested === 0 || requested === current ? 0 : requested;
}

/** Votes a meeting up (1) or down (-1), toggles it off, or clears it (0). Returns null for an unknown meeting. */
export async function setMeetingVote(
  userId: number,
  meetingId: number,
  requested: number,
): Promise<VoteState | null> {
  const db = getDb();
  const meeting = await db.execute(
    sql`SELECT 1 FROM meetings WHERE id = ${meetingId}`,
  );
  if (!meeting.rows.length) return null;

  const current = await db.execute(
    sql`SELECT value FROM meeting_votes WHERE user_id = ${userId} AND meeting_id = ${meetingId}`,
  );
  const next = nextVote(
    Number((current.rows[0] as Row | undefined)?.value ?? 0),
    requested,
  );
  await db.execute(
    next === 0
      ? sql`DELETE FROM meeting_votes WHERE user_id = ${userId} AND meeting_id = ${meetingId}`
      : sql`INSERT INTO meeting_votes (user_id, meeting_id, value) VALUES (${userId}, ${meetingId}, ${next}) ON CONFLICT (user_id, meeting_id) DO UPDATE SET value = EXCLUDED.value`,
  );

  const tally = await db.execute(
    sql`SELECT COALESCE(sum(value), 0)::int AS votes FROM meeting_votes WHERE meeting_id = ${meetingId}`,
  );
  return {
    votes: Number((tally.rows[0] as Row).votes),
    myVote: next,
  };
}

/** Votes an activity up (1) or down (-1), toggles it off, or clears it (0). The caller checks the slug exists. */
export async function setActivityVote(
  userId: number,
  slug: string,
  requested: number,
): Promise<VoteState> {
  const db = getDb();
  const current = await db.execute(
    sql`SELECT value FROM activity_votes WHERE user_id = ${userId} AND slug = ${slug}`,
  );
  const next = nextVote(
    Number((current.rows[0] as Row | undefined)?.value ?? 0),
    requested,
  );
  await db.execute(
    next === 0
      ? sql`DELETE FROM activity_votes WHERE user_id = ${userId} AND slug = ${slug}`
      : sql`INSERT INTO activity_votes (user_id, slug, value) VALUES (${userId}, ${slug}, ${next}) ON CONFLICT (user_id, slug) DO UPDATE SET value = EXCLUDED.value`,
  );

  const tally = await db.execute(
    sql`SELECT COALESCE(sum(value), 0)::int AS votes FROM activity_votes WHERE slug = ${slug}`,
  );
  return {
    votes: Number((tally.rows[0] as Row).votes),
    myVote: next,
  };
}

/**
 * Tallies for many activities in one query. Activities with no votes are absent from the map.
 * `userId` (0 when signed out) picks out that user's own vote.
 */
export async function activityVoteTotals(
  slugs: string[],
  userId = 0,
): Promise<Map<string, VoteState>> {
  const totals = new Map<string, VoteState>();
  if (!slugs.length) return totals;
  const list = sql.join(
    slugs.map((s) => sql`${s}`),
    sql`, `,
  );
  const result = await getDb().execute(
    sql`SELECT slug, sum(value)::int AS votes, max(value) FILTER (WHERE user_id = ${userId}) AS my_vote FROM activity_votes WHERE slug IN (${list}) GROUP BY slug`,
  );
  for (const row of result.rows as Row[]) {
    totals.set(String(row.slug), {
      votes: Number(row.votes),
      myVote: Number(row.my_vote ?? 0),
    });
  }
  return totals;
}
