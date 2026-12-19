import type { APIRoute } from "astro";
import { newChallenge } from "../../../../lib/captcha.ts";
import { json } from "../../../../lib/auth-api.ts";

/** A fresh proof-of-work challenge for the sign-up form and the app. */
export const GET: APIRoute = async () => {
  try {
    return json(await newChallenge());
  } catch {
    return json({ error: "generic" }, 500);
  }
};
