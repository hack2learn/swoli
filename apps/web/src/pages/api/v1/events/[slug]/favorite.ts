import type { APIRoute } from "astro";
import { setEventFavorite } from "@swoli/db";
import { getEvents } from "../../../../../lib/events.ts";
import { favoriteRoute } from "../../../../../lib/favorite-route.ts";

export const POST: APIRoute = async (context) => {
  const slug = context.params.slug!;
  return favoriteRoute(context, slug, async (userId, on) => {
    // Only events that are still to come can be saved.
    if (on && !(await getEvents()).some((e) => e.slug === slug)) return false;
    await setEventFavorite(userId, slug, on);
    return true;
  });
};
