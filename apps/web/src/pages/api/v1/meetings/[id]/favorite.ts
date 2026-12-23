import type { APIRoute } from "astro";
import { addFavorite, removeFavorite } from "@swoli/db";
import { json } from "../../../../../lib/auth-api.ts";
import { favoriteRoute } from "../../../../../lib/favorite-route.ts";

export const POST: APIRoute = async (context) => {
  const id = Number(context.params.id);
  if (!Number.isInteger(id) || id < 1)
    return json({ error: "bad-request" }, 400);
  return favoriteRoute(context, id, async (userId, on) => {
    if (on) return addFavorite(userId, id);
    await removeFavorite(userId, id);
    return true;
  });
};
