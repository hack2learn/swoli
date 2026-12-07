import type { APIRoute } from "astro";
import {
  LANG_COOKIE,
  isLocale,
  localePath,
  splitLocale,
} from "../../i18n/index.ts";
import { safeNextPath } from "../../lib/preferences.ts";

// Remembers the visitor's explicit language choice in a cookie, then shows the same page in that language.
export const POST: APIRoute = async ({ request, cookies, redirect }) => {
  const form = await request.formData();
  const lang = form.get("lang")?.toString();
  const next = splitLocale(safeNextPath(form.get("next"))).path;

  if (!isLocale(lang)) {
    cookies.delete(LANG_COOKIE, { path: "/" });
    return redirect(next, 303);
  }

  cookies.set(LANG_COOKIE, lang, {
    path: "/",
    httpOnly: true,
    secure: import.meta.env.PROD,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 365,
  });

  return redirect(localePath(lang, next), 303);
};
