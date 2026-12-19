import {
  createChallenge,
  randomInt,
  verifySolution,
  type Challenge,
  type Payload,
} from "altcha-lib";
import { deriveKey } from "altcha-lib/algorithms/sha";
import { claimChallenge } from "@swoli/db";

const ALGORITHM = "SHA-256";
// The solver tries counters from 0 up to a secret one: about a second in a phone's browser or in the app.
const MIN_COUNTER = 100_000;
const MAX_COUNTER = 200_000;
const LIFETIME_MS = 30 * 60 * 1000;
const MAX_PAYLOAD = 4096;

/** Signs challenges. OpenTofu sets it on the Lambda; local development uses a fixed one. */
function captchaSecret(): string {
  const secret =
    process.env.CAPTCHA_SECRET ||
    (import.meta.env.DEV ? "local-development-only" : "");
  if (!secret) throw new Error("CAPTCHA_SECRET is not set");
  return secret;
}

export function newChallenge(secret = captchaSecret()): Promise<Challenge> {
  return createChallenge({
    algorithm: ALGORITHM,
    cost: 1,
    counter: randomInt(MAX_COUNTER, MIN_COUNTER),
    deriveKey,
    expiresAt: new Date(Date.now() + LIFETIME_MS),
    hmacSignatureSecret: secret,
  });
}

export interface CaptchaOptions {
  secret?: string;
  claim?: (id: string, expiresAt: Date) => Promise<boolean>;
}

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null;

/** True when `payload` (the widget's base64 field) solves one of our challenges for the first time. */
export async function checkCaptcha(
  payload: unknown,
  { secret = captchaSecret(), claim = claimChallenge }: CaptchaOptions = {},
): Promise<boolean> {
  if (typeof payload !== "string" || !payload || payload.length > MAX_PAYLOAD)
    return false;
  let decoded: unknown;
  try {
    decoded = JSON.parse(Buffer.from(payload, "base64").toString("utf8"));
  } catch {
    return false;
  }
  if (
    !isObject(decoded) ||
    !isObject(decoded.challenge) ||
    !isObject(decoded.challenge.parameters) ||
    !isObject(decoded.solution)
  )
    return false;
  const { challenge, solution } = decoded as unknown as Payload;
  try {
    const result = await verifySolution({
      challenge,
      solution,
      deriveKey,
      hmacSignatureSecret: secret,
    });
    if (!result.verified) return false;
  } catch {
    return false;
  }
  const { expiresAt, nonce } = challenge.parameters;
  if (typeof expiresAt !== "number") return false;
  return claim(nonce, new Date(expiresAt * 1000));
}
