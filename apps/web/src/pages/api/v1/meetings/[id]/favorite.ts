import type { APIRoute } from "astro";
import { addFavorite, databaseConfigured, removeFavorite } from "@swoli/db";
import { allowed, json } from "../../../../../lib/auth-api.ts";

/**
 * Hearts (on=1) or un-hearts (on=0) a meeting for the signed-in user. The app sends JSON with a Bearer
 * token; the website posts a form and is sent back to `next`.
 */
export const POST: APIRoute = async ({ request, locals, params, url }) => {
  const id = Number(params.id);
  if (!Number.isInteger(id) || id < 1)
    return json({ error: "bad-request" }, 400);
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

  if (on) {
    if (!(await addFavorite(locals.user.id, id)))
      return json({ error: "not-found" }, 404);
  } else {
    await removeFavorite(locals.user.id, id);
  }
  if (isForm) {
    const target = /^\/[^/\\]/.test(next) ? next : "/";
    return new Response(null, { status: 303, headers: { location: target } });
  }
  return json({ id, favorite: on });
};
