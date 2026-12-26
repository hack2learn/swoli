import type { APIRoute } from "astro";
import { resolveTimeZone } from "@swoli/resources";
import { dailyReading } from "../../../../lib/readings.ts";

/**
 * Today's General reading for the mobile app. The same for everyone in the same timezone on a day; UTC when `tz` is missing or invalid.
 * `?lang=es` selects Spanish; any other value is English. `?tz=` is an IANA zone name.
 */
export const GET: APIRoute = async ({ url }) => {
  const language = url.searchParams.get("lang") === "es" ? "es" : "en";
  const timeZone = resolveTimeZone(url.searchParams.get("tz"));
  const reading = await dailyReading("general", new Date(), language, timeZone);
  return new Response(JSON.stringify({ reading }), {
    headers: {
      "content-type": "application/json",
      "cache-control": "public, max-age=600",
    },
  });
};
