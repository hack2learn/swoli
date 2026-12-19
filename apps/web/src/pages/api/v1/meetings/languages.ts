import type { APIRoute } from "astro";
import {
  databaseConfigured,
  describeDbError,
  listMeetingLanguages,
} from "@swoli/db";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json",
      "cache-control": "public, max-age=3600",
      "x-robots-tag": "noindex",
    },
  });

/** Languages that meetings are held in, most common first, for the app's language filter. */
export const GET: APIRoute = async () => {
  if (!databaseConfigured()) return json({ error: "unavailable" }, 503);
  try {
    return json({ languages: await listMeetingLanguages() });
  } catch (error) {
    console.error("App language list failed", describeDbError(error));
    return json({ error: "unavailable" }, 503);
  }
};
