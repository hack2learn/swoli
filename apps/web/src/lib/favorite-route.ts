import type { APIContext } from "astro";
import { databaseConfigured } from "@swoli/db";
import { allowed, json } from "./auth-api.ts";

/**
 * Hearts (on=1) or un-hearts (on=0) something for the signed-in user. The app sends JSON with a Bearer
 * token; the website posts a form and is sent back to `next`. `save` returns false when there is no such thing.
 */
export async function favoriteRoute(
  { request, locals, url }: APIContext,
  id: number | string,
  save: (userId: number, on: boolean) => Promise<boolean>,
): Promise<Response> {
  if (!allowed(request, url)) return json({ error: "forbidden" }, 403);
  if (!locals.user) return json({ error: "signin" }, 401);
  if (!databaseConfigured()) return json({ error: "unavailable" }, 503);

  const isForm = (request.headers.get("content-type") ?? "").includes("form");
  let on: boolean;
  let next = "";
  try {
    if (isForm) {
      const form = await request.formData();
      on = form.get("on") !== "0";
      next = String(form.get("next") ?? "");
    } else {
      const body = (await request.json()) as { on?: unknown };
      on = body.on !== false && body.on !== 0 && body.on !== "0";
    }
  } catch {
    return json({ error: "bad-request" }, 400);
  }

  if (!(await save(locals.user.id, on)))
    return json({ error: "not-found" }, 404);
  if (isForm) {
    const target = /^\/[^/\\]/.test(next) ? next : "/";
    return new Response(null, { status: 303, headers: { location: target } });
  }
  return json({ id, favorite: on });
}
