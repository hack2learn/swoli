import type { APIRoute } from "astro";
import {
  DISPLAY_COOKIE,
  displayFromForm,
  serializeDisplay,
} from "../../lib/display.ts";
import { safeNextPath } from "../../lib/preferences.ts";

// Remembers how the visitor wants the site to look (light, dark or the system's choice, and the
// color-blind friendly palette), then goes back. It is only used to style the page.
export const POST: APIRoute = async ({ request, cookies, redirect }) => {
  const form = await request.formData();
  const value = serializeDisplay(displayFromForm(form));
  const next = safeNextPath(form.get("next"));

  if (value) {
    cookies.set(DISPLAY_COOKIE, value, {
      path: "/",
      httpOnly: true,
      secure: import.meta.env.PROD,
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 365,
    });
  } else {
    cookies.delete(DISPLAY_COOKIE, { path: "/" });
  }

  return redirect(next, 303);
};
