import type { APIRoute } from "astro";
import { databaseConfigured, describeDbError, getMeeting } from "@swoli/db";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json",
      "cache-control": "public, max-age=300",
      "x-robots-tag": "noindex",
    },
  });

/** One meeting for the mobile app. */
export const GET: APIRoute = async ({ params }) => {
  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0)
    return json({ error: "not-found" }, 404);
  if (!databaseConfigured()) return json({ error: "unavailable" }, 503);
  try {
    const meeting = await getMeeting(id);
    return meeting ? json({ meeting }) : json({ error: "not-found" }, 404);
  } catch (error) {
    console.error("App meeting lookup failed", describeDbError(error));
    return json({ error: "unavailable" }, 503);
  }
};
