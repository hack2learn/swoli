import type { APIRoute } from "astro";
import { SESSION_COOKIE } from "../../../../lib/auth.ts";
import { endSession } from "../../../../lib/auth-actions.ts";
import { allowed, json } from "../../../../lib/auth-api.ts";

export const POST: APIRoute = async ({ request, url, cookies, locals }) => {
  if (!allowed(request, url)) return json({ error: "generic" }, 403);
  try {
    if (locals.sessionToken) await endSession(locals.sessionToken);
  } catch {
    // The cookie is cleared either way.
  }
  cookies.delete(SESSION_COOKIE, { path: "/" });
  return json({ ok: true });
};
