import type { APIRoute } from "astro";
import { dailyReading } from "../../../../lib/readings.ts";

/**
 * Today's General reading for the mobile app. Public and the same for everyone on a UTC day.
 * `?lang=es` selects Spanish; any other value is English.
 */
export const GET: APIRoute = async ({ url }) => {
  const language = url.searchParams.get("lang") === "es" ? "es" : "en";
  const reading = await dailyReading("general", new Date(), language);
  return new Response(JSON.stringify({ reading }), {
    headers: {
      "content-type": "application/json",
      "cache-control": "public, max-age=600",
    },
  });
};
