import type { APIRoute } from "astro";
import { databaseConfigured } from "@swoli/db";
import { signUp } from "../../../../lib/auth-actions.ts";
import {
  allowed,
  authResponse,
  json,
  readBody,
} from "../../../../lib/auth-api.ts";

export const POST: APIRoute = async ({ request, url, cookies }) => {
  if (!databaseConfigured() || !allowed(request, url))
    return json({ error: "generic" }, 403);
  const body = await readBody(request);
  try {
    return authResponse(
      await signUp(body.username, body.password, body.altcha, body.soberDate),
      cookies,
      request,
    );
  } catch {
    return json({ error: "generic" }, 500);
  }
};
