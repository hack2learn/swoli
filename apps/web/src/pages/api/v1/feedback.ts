import type { APIRoute } from "astro";
import { databaseConfigured } from "@swoli/db";
import { allowedEntry, json, readBody } from "../../../lib/auth-api.ts";
import { submitFeedback } from "../../../lib/feedback.ts";

const STATUS = {
  message: 400,
  email: 400,
  captcha: 400,
  generic: 500,
} as const;

export const POST: APIRoute = async ({ request, url, locals }) => {
  // The captcha's single-use claim needs the database.
  if (!databaseConfigured() || !allowedEntry(request, url))
    return json({ error: "generic" }, 403);
  const body = await readBody(request);
  const mobile = request.headers.get("x-client") === "mobile";
  try {
    const result = await submitFeedback({
      message: body.message,
      email: body.email,
      captcha: body.altcha,
      username: locals.user?.username ?? null,
      site: mobile ? `${url.origin} (mobile app)` : url.origin,
      locale: body.locale === "es" ? "es" : "en",
    });
    return result.ok
      ? json({ ok: true })
      : json({ error: result.error }, STATUS[result.error]);
  } catch (e) {
    // Only the error's name: the message could echo user input.
    console.error("Feedback failed", e instanceof Error ? e.name : "unknown");
    return json({ error: "generic" }, 500);
  }
};
