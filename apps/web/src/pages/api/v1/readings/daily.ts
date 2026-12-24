import type { APIRoute } from "astro";
import { dailyReading } from "../../../../lib/readings.ts";

/** Today's General reading for the mobile app. Public and the same for everyone on a UTC day. */
export const GET: APIRoute = async () =>
  new Response(JSON.stringify({ reading: await dailyReading("general") }), {
    headers: {
      "content-type": "application/json",
      "cache-control": "public, max-age=600",
    },
  });
