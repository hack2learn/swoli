import type { APIRoute } from "astro";
import { COUNTRY_COOKIE, parseCountryChoice } from "../../lib/country.ts";
import { safeNextPath } from "../../lib/preferences.ts";

// Remembers the country the visitor picked (only used to show the right helplines), then goes back.
export const POST: APIRoute = async ({ request, cookies, redirect }) => {
  const form = await request.formData();
  const choice = parseCountryChoice(form.get("country")?.toString());
  const next = new URL(
    safeNextPath(form.get("next")),
    "https://placeholder.invalid",
  );
  // The address's own ?country= would override the choice we just saved.
  next.searchParams.delete("country");

  if (choice) {
    cookies.set(COUNTRY_COOKIE, choice, {
      path: "/",
      httpOnly: true,
      secure: import.meta.env.PROD,
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 365,
    });
  } else {
    cookies.delete(COUNTRY_COOKIE, { path: "/" });
  }

  return redirect(`${next.pathname}${next.search}`, 303);
};
