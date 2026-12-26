import type { APIRoute } from "astro";
import { databaseConfigured } from "@swoli/db";
import { signIn } from "../../../../lib/auth-actions.ts";
import {
  allowedEntry,
  authResponse,
  json,
  readBody,
} from "../../../../lib/auth-api.ts";

export const POST: APIRoute = async ({ request, url, cookies }) => {
  if (!databaseConfigured() || !allowedEntry(request, url))
    return json({ error: "generic" }, 403);
  const body = await readBody(request);
  try {
    return authResponse(
      await signIn(body.username, body.password),
      cookies,
      request,
    );
  } catch {
    return json({ error: "generic" }, 500);
  }
};
