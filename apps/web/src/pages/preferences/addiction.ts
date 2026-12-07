import type { APIRoute } from "astro";
import {
  ADDICTION_COOKIE,
  parseAddictionCookie,
  safeNextPath,
} from "../../lib/preferences.ts";

// Stores the visitor's addiction filter in a cookie. It never leaves the visitor's browser except
// as part of requests to this site, and it is not logged.
export const POST: APIRoute = async ({ request, cookies, redirect }) => {
  const form = await request.formData();
  const addiction = parseAddictionCookie(form.get("addiction")?.toString());

  if (addiction) {
    cookies.set(ADDICTION_COOKIE, addiction, {
      path: "/",
      httpOnly: true,
      secure: import.meta.env.PROD,
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 365,
    });
  } else {
    cookies.delete(ADDICTION_COOKIE, { path: "/" });
  }

  return redirect(safeNextPath(form.get("next")), 303);
};
