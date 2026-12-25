import type { APIContext } from "astro";
import { databaseConfigured, type VoteState } from "@swoli/db";
import { allowed, json } from "./auth-api.ts";

/**
 * Votes up (1) or down (-1), or clears (0), on something for the signed-in user. The app sends JSON with a Bearer
 * token and gets the new tally back; the website posts a form and is sent back to `next`. `save` returns null
 * when there is no such thing.
 */
export async function voteRoute(
  { request, locals, url }: APIContext,
  id: number | string,
  save: (userId: number, value: number) => Promise<VoteState | null>,
): Promise<Response> {
  if (!allowed(request, url)) return json({ error: "forbidden" }, 403);
  if (!locals.user) return json({ error: "signin" }, 401);
  if (!databaseConfigured()) return json({ error: "unavailable" }, 503);

  const isForm = (request.headers.get("content-type") ?? "").includes("form");
  let value: unknown;
  let next = "";
  try {
    if (isForm) {
      const form = await request.formData();
      value = Number(form.get("value"));
      next = String(form.get("next") ?? "");
    } else {
      value = ((await request.json()) as { value?: unknown }).value;
    }
  } catch {
    return json({ error: "bad-request" }, 400);
  }
  if (value !== 1 && value !== -1 && value !== 0)
    return json({ error: "bad-request" }, 400);

  const state = await save(locals.user.id, value);
  if (!state) return json({ error: "not-found" }, 404);
  if (isForm) {
    const target = /^\/[^/\\]/.test(next) ? next : "/";
    return new Response(null, { status: 303, headers: { location: target } });
  }
  return json({ id, ...state });
}
