import type { APIRoute } from "astro";
import { ACTIVITIES } from "@swoli/resources";
import { setActivityVote } from "@swoli/db";
import { voteRoute } from "../../../../../lib/vote-route.ts";

export const POST: APIRoute = async (context) => {
  const slug = context.params.slug!;
  return voteRoute(context, slug, async (userId, value) => {
    if (!ACTIVITIES.some((a) => a.slug === slug)) return null;
    return setActivityVote(userId, slug, value);
  });
};
