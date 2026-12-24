import type { APIRoute } from "astro";
import { generalReading } from "../../../../lib/readings.ts";

/** Today's General reading for the mobile app. Public and the same for everyone on a UTC day. */
export const GET: APIRoute = async () =>
  new Response(JSON.stringify({ reading: await generalReading() }), {
    headers: {
      "content-type": "application/json",
      "cache-control": "public, max-age=600",
    },
  });
