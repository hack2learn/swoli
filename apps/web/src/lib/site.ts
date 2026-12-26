/** Canonical public origin: every canonical, hreflang, sitemap and og:url value uses it. */
export const SITE_ORIGIN = "https://www.soberwayoflife.org";

/** Indexable paths without locale prefix; each one is listed in the sitemap for every locale. */
export const PUBLIC_PATHS = [
  "/",
  "/about",
  "/activities",
  "/events",
  "/help",
  "/meetings",
  "/resources",
  "/stories",
] as const;
