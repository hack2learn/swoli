import type { APIRoute } from "astro";
import { setMeetingVote } from "@swoli/db";
import { json } from "../../../../../lib/auth-api.ts";
import { voteRoute } from "../../../../../lib/vote-route.ts";

export const POST: APIRoute = async (context) => {
  const id = Number(context.params.id);
  if (!Number.isInteger(id) || id < 1)
    return json({ error: "bad-request" }, 400);
  return voteRoute(context, id, (userId, value) =>
    setMeetingVote(userId, id, value),
  );
};
