import type { APIRoute } from "astro";
import { databaseConfigured, listFavoriteIds } from "@swoli/db";
import { json } from "../../../lib/auth-api.ts";

export const GET: APIRoute = async ({ locals }) => {
  if (!locals.user) return json({ error: "signin" }, 401);
  if (!databaseConfigured()) return json({ error: "unavailable" }, 503);
  return json({ ids: await listFavoriteIds(locals.user.id) });
};
