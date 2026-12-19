import type { APIRoute } from "astro";
import { SESSION_COOKIE } from "../../../../lib/auth.ts";
import {
  newRecoveryCodes,
  removeAccount,
} from "../../../../lib/auth-actions.ts";
import { allowed, json } from "../../../../lib/auth-api.ts";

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
