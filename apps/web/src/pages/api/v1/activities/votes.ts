import type { APIRoute } from "astro";
import { activitiesInCity, findActivityCity } from "@swoli/resources";
import { activityVoteTotals, databaseConfigured } from "@swoli/db";
import { json } from "../../../../lib/auth-api.ts";

/** Vote tallies for every activity in a city, for the mobile app. `myVote` is the signed-in user's own vote. */
export const GET: APIRoute = async ({ url, locals }) => {
  const city = findActivityCity(url.searchParams.get("city") ?? "");
  if (!city) return json({ error: "not_found" }, 404);
  const tallies = databaseConfigured()
    ? await activityVoteTotals(
        activitiesInCity(city.slug).map((a) => a.slug),
        locals.user?.id ?? 0,
      )
    : new Map();
  return json({ tallies: Object.fromEntries(tallies) });
};
