import { sql } from "drizzle-orm";
import { getDb } from "./client.ts";

type Row = Record<string, unknown>;

export interface AccountUser {
  id: number;
  username: string;
  soberDate: string | null;
}

export interface StoredUser extends AccountUser {
  passwordHash: string;
}

const soberDateOf = (row: Row) =>
  row.sober_date === null ? null : String(row.sober_date);

const rows = async (query: ReturnType<typeof sql>) =>
  (await getDb().execute(query)).rows as Row[];

/** Creates the user with its recovery code hashes. Returns null when the name is taken. */
export async function createUser(
  username: string,
  passwordHash: string,
  recoveryHashes: string[],
  soberDate: string | null,
): Promise<AccountUser | null> {
  const created = await rows(
    sql`INSERT INTO users (username, password_hash, sober_date) VALUES (${username}, ${passwordHash}, ${soberDate}::date) ON CONFLICT (username) DO NOTHING RETURNING id, username`,
  );
  if (!created.length) return null;
  const user = {
    id: Number(created[0].id),
    username: String(created[0].username),
    soberDate,
  };
  for (const hash of recoveryHashes) {
    await getDb().execute(
      sql`INSERT INTO recovery_codes (user_id, code_hash) VALUES (${user.id}, ${hash})`,
    );
  }
  return user;
}

export async function findUser(username: string): Promise<StoredUser | null> {
  const r = await rows(
    sql`SELECT id, username, password_hash, sober_date::text AS sober_date FROM users WHERE username = ${username}`,
  );
  if (!r.length) return null;
  return {
    id: Number(r[0].id),
    username: String(r[0].username),
    passwordHash: String(r[0].password_hash),
    soberDate: soberDateOf(r[0]),
  };
}

export async function createSession(
  userId: number,
  tokenHash: string,
  expiresAt: Date,
): Promise<void> {
  await getDb().execute(
    sql`INSERT INTO sessions (user_id, token_hash, expires_at) VALUES (${userId}, ${tokenHash}, ${expiresAt.toISOString()})`,
  );
  // Old sessions are cleaned up as new ones start.
  await getDb().execute(sql`DELETE FROM sessions WHERE expires_at < now()`);
}

export async function userForSession(
  tokenHash: string,
): Promise<AccountUser | null> {
  const r = await rows(
    sql`SELECT u.id, u.username, u.sober_date::text AS sober_date FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ${tokenHash} AND s.expires_at > now()`,
  );
  return r.length
    ? {
        id: Number(r[0].id),
        username: String(r[0].username),
        soberDate: soberDateOf(r[0]),
      }
    : null;
}

export async function deleteSession(tokenHash: string): Promise<void> {
  await getDb().execute(
    sql`DELETE FROM sessions WHERE token_hash = ${tokenHash}`,
  );
}

export async function deleteAllSessions(userId: number): Promise<void> {
  await getDb().execute(sql`DELETE FROM sessions WHERE user_id = ${userId}`);
}

export async function setPassword(
  userId: number,
  passwordHash: string,
): Promise<void> {
  await getDb().execute(
    sql`UPDATE users SET password_hash = ${passwordHash} WHERE id = ${userId}`,
  );
}

export async function setSoberDate(
  userId: number,
  soberDate: string | null,
): Promise<void> {
  await getDb().execute(
    sql`UPDATE users SET sober_date = ${soberDate}::date WHERE id = ${userId}`,
  );
}

/** The unused recovery code hashes, so a code can be checked against them. */
export async function unusedRecoveryHashes(
  userId: number,
): Promise<{ id: number; hash: string }[]> {
  const r = await rows(
    sql`SELECT id, code_hash FROM recovery_codes WHERE user_id = ${userId} AND used_at IS NULL`,
  );
  return r.map((x) => ({ id: Number(x.id), hash: String(x.code_hash) }));
}

/** Marks a code used. Returns false when someone else used it first. */
export async function useRecoveryCode(id: number): Promise<boolean> {
  const r = await rows(
    sql`UPDATE recovery_codes SET used_at = now() WHERE id = ${id} AND used_at IS NULL RETURNING id`,
  );
  return r.length > 0;
}

export async function replaceRecoveryCodes(
  userId: number,
  hashes: string[],
): Promise<void> {
  await getDb().execute(
    sql`DELETE FROM recovery_codes WHERE user_id = ${userId}`,
  );
  for (const hash of hashes) {
    await getDb().execute(
      sql`INSERT INTO recovery_codes (user_id, code_hash) VALUES (${userId}, ${hash})`,
    );
  }
}

/** Removes the account, its sessions, recovery codes and favorites. */
export async function deleteUser(userId: number): Promise<void> {
  await getDb().execute(sql`DELETE FROM users WHERE id = ${userId}`);
}

/** Records a solved sign-up challenge. Returns false when it was already used. Expired ones are forgotten. */
export async function claimChallenge(
  id: string,
  expiresAt: Date,
): Promise<boolean> {
  await getDb().execute(
    sql`DELETE FROM used_challenges WHERE expires_at < now()`,
  );
  const r = await rows(
    sql`INSERT INTO used_challenges (id, expires_at) VALUES (${id}, ${expiresAt.toISOString()}) ON CONFLICT (id) DO NOTHING RETURNING id`,
  );
  return r.length > 0;
}
