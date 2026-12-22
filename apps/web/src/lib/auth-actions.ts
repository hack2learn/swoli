import { parseSoberDate } from "@swoli/i18n/sober";
import {
  createSession,
  createUser,
  deleteSession,
  deleteUser,
  findUser,
  replaceRecoveryCodes,
  setPassword,
  setSoberDate,
  deleteAllSessions,
  unusedRecoveryHashes,
  useRecoveryCode,
  userForSession,
  type AccountUser,
} from "@swoli/db";
import {
  SESSION_DAYS,
  clearFailures,
  dummyHash,
  generateRecoveryCodes,
  hashPassword,
  hashRecoveryCode,
  hashSessionToken,
  newSessionToken,
  noteFailure,
  normalizeRecoveryCode,
  normalizeUsername,
  tooManyFailures,
  validPassword,
  verifyPassword,
} from "./auth.ts";
import { checkCaptcha } from "./captcha.ts";

export type AuthError =
  | "username"
  | "password"
  | "taken"
  | "credentials"
  | "recovery"
  | "tooMany"
  | "captcha"
  | "soberDate"
  | "generic";

export type AuthResult =
  | {
      ok: true;
      user: AccountUser;
      token: string;
      expiresAt: Date;
      recoveryCodes?: string[];
    }
  | { ok: false; error: AuthError };

async function startSession(user: AccountUser) {
  const { token, hash } = newSessionToken();
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await createSession(user.id, hash, expiresAt);
  return { token, expiresAt };
}

export async function signUp(
  usernameInput: unknown,
  password: unknown,
  captcha: unknown,
  soberDateInput?: unknown,
): Promise<AuthResult> {
  const username = normalizeUsername(usernameInput);
  if (!username) return { ok: false, error: "username" };
  if (!validPassword(password)) return { ok: false, error: "password" };
  const soberDate = parseSoberDate(soberDateInput);
  if (soberDate === undefined) return { ok: false, error: "soberDate" };
  if (!(await checkCaptcha(captcha))) return { ok: false, error: "captcha" };
  const codes = generateRecoveryCodes();
  const user = await createUser(
    username,
    await hashPassword(password),
    codes.map(hashRecoveryCode),
    soberDate,
  );
  if (!user) return { ok: false, error: "taken" };
  return {
    ok: true,
    user,
    recoveryCodes: codes,
    ...(await startSession(user)),
  };
}

export async function signIn(
  usernameInput: unknown,
  password: unknown,
): Promise<AuthResult> {
  const username = normalizeUsername(usernameInput);
  if (!username || typeof password !== "string")
    return { ok: false, error: "credentials" };
  const key = `login:${username}`;
  if (tooManyFailures(key)) return { ok: false, error: "tooMany" };
  const stored = await findUser(username);
  const good = await verifyPassword(
    password,
    stored?.passwordHash ?? (await dummyHash()),
  );
  if (!stored || !good) {
    noteFailure(key);
    return { ok: false, error: "credentials" };
  }
  clearFailures(key);
  const user = {
    id: stored.id,
    username: stored.username,
    soberDate: stored.soberDate,
  };
  return { ok: true, user, ...(await startSession(user)) };
}

/** Sets a new password with a recovery code, ends every old session and issues fresh codes. */
export async function recover(
  usernameInput: unknown,
  codeInput: unknown,
  newPassword: unknown,
): Promise<AuthResult> {
  const username = normalizeUsername(usernameInput);
  const code = normalizeRecoveryCode(codeInput);
  if (!validPassword(newPassword)) return { ok: false, error: "password" };
  if (!username || !code) return { ok: false, error: "recovery" };
  const key = `recover:${username}`;
  if (tooManyFailures(key)) return { ok: false, error: "tooMany" };
  const stored = await findUser(username);
  const wanted = hashRecoveryCode(code);
  const match = stored
    ? (await unusedRecoveryHashes(stored.id)).find((c) => c.hash === wanted)
    : undefined;
  if (!stored || !match || !(await useRecoveryCode(match.id))) {
    noteFailure(key);
    return { ok: false, error: "recovery" };
  }
  clearFailures(key);
  await setPassword(stored.id, await hashPassword(newPassword));
  await deleteAllSessions(stored.id);
  const codes = generateRecoveryCodes();
  await replaceRecoveryCodes(stored.id, codes.map(hashRecoveryCode));
  const user = {
    id: stored.id,
    username: stored.username,
    soberDate: stored.soberDate,
  };
  return {
    ok: true,
    user,
    recoveryCodes: codes,
    ...(await startSession(user)),
  };
}

export async function newRecoveryCodes(userId: number): Promise<string[]> {
  const codes = generateRecoveryCodes();
  await replaceRecoveryCodes(userId, codes.map(hashRecoveryCode));
  return codes;
}

export const sessionUser = (token: string | undefined) =>
  token ? userForSession(hashSessionToken(token)) : Promise.resolve(null);

export const endSession = (token: string) =>
  deleteSession(hashSessionToken(token));

export const saveSoberDate = (userId: number, soberDate: string | null) =>
  setSoberDate(userId, soberDate);

export const removeAccount = (userId: number) => deleteUser(userId);
