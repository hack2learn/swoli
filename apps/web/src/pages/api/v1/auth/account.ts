import type { APIRoute } from "astro";
import { parseSoberDate } from "@swoli/i18n/sober";
import { SESSION_COOKIE } from "../../../../lib/auth.ts";
import {
  newRecoveryCodes,
  removeAccount,
  saveSoberDate,
} from "../../../../lib/auth-actions.ts";
import { allowed, json, readBody } from "../../../../lib/auth-api.ts";

/** POST makes new recovery codes (the old ones stop working). */
export const POST: APIRoute = async ({ request, url, locals }) => {
  if (!allowed(request, url) || !locals.user)
    return json({ error: "credentials" }, 401);
  try {
    return json({ recoveryCodes: await newRecoveryCodes(locals.user.id) });
  } catch {
    return json({ error: "generic" }, 500);
  }
};

/** PATCH sets the sober date; null or "" clears it. */
export const PATCH: APIRoute = async ({ request, url, locals }) => {
  if (!allowed(request, url) || !locals.user)
    return json({ error: "credentials" }, 401);
  const body = await readBody(request);
  // A missing field (empty or broken body) must never erase a saved date.
  const soberDate =
    "soberDate" in body ? parseSoberDate(body.soberDate) : undefined;
  if (soberDate === undefined) return json({ error: "soberDate" }, 400);
  try {
    await saveSoberDate(locals.user.id, soberDate);
  } catch {
    return json({ error: "generic" }, 500);
  }
  return json({ soberDate });
};

/** DELETE removes the account and everything tied to it. */
export const DELETE: APIRoute = async ({ request, url, cookies, locals }) => {
  if (!allowed(request, url) || !locals.user)
    return json({ error: "credentials" }, 401);
  try {
    await removeAccount(locals.user.id);
  } catch {
    return json({ error: "generic" }, 500);
  }
  cookies.delete(SESSION_COOKIE, { path: "/" });
  return json({ ok: true });
};
