import type { APIRoute } from "astro";
import { getEvents } from "../../../lib/events.ts";

/** Upcoming events for the mobile app. Public and the same for everyone. */
export const GET: APIRoute = async () =>
  new Response(JSON.stringify({ events: await getEvents() }), {
    headers: {
      "content-type": "application/json",
      "cache-control": "public, max-age=600",
    },
  });
