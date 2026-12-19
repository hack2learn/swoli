import {
  solveChallenge,
  type Challenge,
  type DeriveKeyFunction,
} from "altcha-lib";
import { sha256 } from "@noble/hashes/sha2.js";

// altcha-lib's SHA-256 key derivation in plain JS: Hermes has no crypto.subtle.
const deriveKey: DeriveKeyFunction = async (parameters, salt, password) => {
  let key = new Uint8Array(salt.length + password.length);
  key.set(salt);
  key.set(password, salt.length);
  for (let i = 0; i < Math.max(1, parameters.cost); i++) key = sha256(key);
  return { derivedKey: key.slice(0, parameters.keyLength ?? 32) };
};

/** Solves a sign-up challenge from /api/v1/auth/challenge. Returns the payload the server expects, or null. */
export async function solveCaptcha(
  challenge: Challenge,
): Promise<string | null> {
  const solution = await solveChallenge({ challenge, deriveKey });
  if (!solution) return null;
  return btoa(
    JSON.stringify({
      challenge: {
        parameters: challenge.parameters,
        signature: challenge.signature,
      },
      solution,
    }),
  );
}
