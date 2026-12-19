import {
  createHash,
  randomBytes,
  scrypt as scryptCb,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCb) as (
  password: string,
  salt: Buffer,
  keylen: number,
  options: { N: number; r: number; p: number; maxmem: number },
) => Promise<Buffer>;

export const SESSION_COOKIE = "swoli_session";
export const SESSION_DAYS = 60;

const N = 2 ** 15;
const R = 8;
const P = 1;
const KEYLEN = 32;
const MAXMEM = 96 * 1024 * 1024;

export function normalizeUsername(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const name = value.trim().toLowerCase();
  return /^[a-z0-9._-]{3,30}$/.test(name) ? name : null;
}

export function validPassword(value: unknown): value is string {
  return typeof value === "string" && value.length >= 10 && value.length <= 200;
}

/** Memory-hard hash with its own random salt: `scrypt$N$r$p$salt$hash`. */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await scrypt(password, salt, KEYLEN, {
    N,
    r: R,
    p: P,
    maxmem: MAXMEM,
  });
  return `scrypt$${N}$${R}$${P}$${salt.toString("base64")}$${hash.toString("base64")}`;
}

export async function verifyPassword(
  password: string,
  stored: string,
): Promise<boolean> {
  const [kind, n, r, p, salt, hash] = stored.split("$");
  if (kind !== "scrypt" || !salt || !hash) return false;
  const expected = Buffer.from(hash, "base64");
  const actual = await scrypt(
    password,
    Buffer.from(salt, "base64"),
    expected.length,
    {
      N: Number(n),
      r: Number(r),
      p: Number(p),
      maxmem: MAXMEM,
    },
  );
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

// Checked when the username does not exist, so a wrong name takes as long as a wrong password.
let dummy: Promise<string> | undefined;
export function dummyHash(): Promise<string> {
  dummy ??= hashPassword(randomBytes(12).toString("hex"));
  return dummy;
}

const sha256 = (value: string) =>
  createHash("sha256").update(value).digest("hex");

export function newSessionToken(): { token: string; hash: string } {
  const token = randomBytes(32).toString("base64url");
  return { token, hash: sha256(token) };
}

export const hashSessionToken = sha256;

const ALPHABET = "ABCDEFGHJKMNPQRSTVWXYZ23456789";

/** Ten codes like `K7QD-4M2X-9TWB`. 12 characters, so about 58 bits each. */
export function generateRecoveryCodes(count = 10): string[] {
  return Array.from({ length: count }, () => {
    const bytes = randomBytes(12);
    const chars = Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]);
    return [chars.slice(0, 4), chars.slice(4, 8), chars.slice(8)]
      .map((g) => g.join(""))
      .join("-");
  });
}

export function normalizeRecoveryCode(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const code = value.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return code.length === 12 ? code : null;
}

/** The codes are random, so a plain hash is enough to store. */
export const hashRecoveryCode = (code: string) =>
  sha256(`recovery:${normalizeRecoveryCode(code) ?? code}`);

/**
 * A small in-memory limit on failed attempts. Each server instance counts on its own, so this slows
 * guessing but is not a hard limit; the password hash cost does the rest.
 */
const failures = new Map<string, { count: number; first: number }>();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES = 8;

export function tooManyFailures(key: string, now = Date.now()): boolean {
  const entry = failures.get(key);
  if (!entry) return false;
  if (now - entry.first > WINDOW_MS) {
    failures.delete(key);
    return false;
  }
  return entry.count >= MAX_FAILURES;
}

export function noteFailure(key: string, now = Date.now()): void {
  const entry = failures.get(key);
  if (!entry || now - entry.first > WINDOW_MS) {
    if (failures.size > 5000) failures.clear();
    failures.set(key, { count: 1, first: now });
  } else entry.count += 1;
}

export function clearFailures(key: string): void {
  failures.delete(key);
}

/** Cookie requests that change things must come from this site (on top of SameSite). */
export function sameOrigin(request: Request, url: URL): boolean {
  const origin = request.headers.get("origin");
  if (origin) return origin === url.origin;
  const site = request.headers.get("sec-fetch-site");
  return site === "same-origin" || site === "none";
}
