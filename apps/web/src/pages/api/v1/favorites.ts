import type { APIRoute } from "astro";
import {
  databaseConfigured,
  listEventFavorites,
  listFavoriteIds,
} from "@swoli/db";
import { json } from "../../../lib/auth-api.ts";

export const GET: APIRoute = async ({ locals }) => {
  if (!locals.user) return json({ error: "signin" }, 401);
  if (!databaseConfigured()) return json({ error: "unavailable" }, 503);
  const [ids, events] = await Promise.all([
    listFavoriteIds(locals.user.id),
    listEventFavorites(locals.user.id),
  ]);
  return json({ ids, events });
};
