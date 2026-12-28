import { timingSafeEqual } from "node:crypto";
import { defineMiddleware } from "astro:middleware";
import {
  DEFAULT_LOCALE,
  LANG_COOKIE,
  localePath,
  negotiateLocale,
  splitLocale,
} from "./i18n/locales.ts";
import { DISPLAY_COOKIE, parseDisplay } from "./lib/display.ts";
import { COUNTRY_COOKIE, parseCountryChoice } from "./lib/country.ts";
import { pageViewLog, viewerCountry } from "./lib/viewer-metrics.ts";
import { SESSION_COOKIE } from "./lib/auth.ts";
import { sessionUser } from "./lib/auth-actions.ts";
import { databaseConfigured } from "@swoli/db";
import { ADDICTION_COOKIE, parseAddictionCookie } from "./lib/preferences.ts";

const SECURITY_HEADERS: Record<string, string> = {
  "Strict-Transport-Security": "max-age=63072000; includeSubDomains",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin",
  "Permissions-Policy":
    "camera=(), microphone=(), geolocation=(self), interest-cohort=()",
  // Maps load from Amazon Location (tiles, styles, icons and fonts) in the visitor's browser.
  "Content-Security-Policy":
    "default-src 'self'; img-src 'self' data: blob: https://maps.geo.us-east-1.amazonaws.com; " +
    "style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; " +
    "connect-src 'self' https://maps.geo.us-east-1.amazonaws.com; worker-src 'self' blob:; " +
    "child-src 'self' blob:; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
};

// Paths that are not translated pages and must never be redirected to a language prefix.
const UNPREFIXED =
  /^\/(api|preferences|healthz|_astro|images)(\/|$)|^\/[^/]*\.[a-z0-9]+$/i;

// Browsers send Origin on cross-site requests; only this site and its app hosts may call the API from a page.
const API_ORIGINS = new Set([
  "https://soberwayoflife.org",
  "https://www.soberwayoflife.org",
  "https://beta.soberwayoflife.org",
  "https://staging.soberwayoflife.org",
]);

function trustedApiOrigin(origin: string): boolean {
  if (API_ORIGINS.has(origin)) return true;
  return import.meta.env.DEV && origin.startsWith("http://localhost:");
}

function hasValidOriginSecret(header: string | null): boolean {
  const expected = process.env.ORIGIN_SECRET;
  if (!expected) return true; // local development
  if (!header) return false;

  const a = Buffer.from(header);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export const onRequest = defineMiddleware(async (context, next) => {
  const { pathname } = context.url;

  // Requests must come through CloudFront (which adds the secret). The readiness probe is exempt.
  if (
    pathname !== "/healthz" &&
    !hasValidOriginSecret(context.request.headers.get("x-origin-verify"))
  ) {
    return new Response("Forbidden", { status: 403 });
  }

  const origin = context.request.headers.get("origin");
  if (pathname.startsWith("/api/") && origin && !trustedApiOrigin(origin)) {
    return new Response("Forbidden", { status: 403 });
  }

  // One count per page view that reaches the web Lambda; the country header is the only identifier.
  if (context.request.method === "GET" && !UNPREFIXED.test(pathname))
    console.log(pageViewLog(viewerCountry(context.request.headers)));

  context.locals.addiction = parseAddictionCookie(
    context.cookies.get(ADDICTION_COOKIE)?.value,
  );

  // The mobile app sends its session as a Bearer token; the website uses the cookie.
  const bearer = context.request.headers
    .get("authorization")
    ?.match(/^Bearer (.+)$/)?.[1];
  const token = bearer ?? context.cookies.get(SESSION_COOKIE)?.value ?? null;
  context.locals.sessionToken = token;
  context.locals.user = null;
  if (token && databaseConfigured()) {
    try {
      context.locals.user = await sessionUser(token);
    } catch {
      // A database problem must not break pages for signed-out content.
    }
  }

  context.locals.display = parseDisplay(
    context.cookies.get(DISPLAY_COOKIE)?.value,
  );

  context.locals.country = parseCountryChoice(
    context.cookies.get(COUNTRY_COOKIE)?.value,
  );

  const fromPath = splitLocale(pathname);
  const preferred = negotiateLocale(
    context.request.headers.get("accept-language"),
    context.cookies.get(LANG_COOKIE)?.value,
  );
  context.locals.locale = fromPath.locale ?? preferred;

  const isPage =
    context.request.method === "GET" || context.request.method === "HEAD";

  // English has no prefix: "/en/..." moves to the bare path so each page has one URL.
  if (isPage && fromPath.locale === DEFAULT_LOCALE) {
    return new Response(null, {
      status: 301,
      headers: { Location: fromPath.path + context.url.search },
    });
  }

  // Pages without a prefix go to the visitor's language. Spanish redirects to /es/; English is served
  // internally from /en/ so the visitor keeps the bare URL.
  const unprefixedPage =
    isPage && !fromPath.locale && !UNPREFIXED.test(pathname);
  if (unprefixedPage && preferred !== DEFAULT_LOCALE) {
    return new Response(null, {
      status: 302,
      headers: {
        Location: localePath(preferred, pathname) + context.url.search,
        Vary: "Accept-Language, Cookie",
        "Cache-Control": "private, no-store",
      },
    });
  }

  const response = unprefixedPage
    ? await next(localePath(DEFAULT_LOCALE, pathname) + context.url.search)
    : await next();

  for (const [name, value] of Object.entries(SECURITY_HEADERS))
    response.headers.set(name, value);
  // Pages depend on the visitor's cookie, so they must never be shared between visitors.
  if (response.headers.get("content-type")?.startsWith("text/html")) {
    response.headers.set("Cache-Control", "private, no-cache");
    response.headers.set("Content-Language", context.locals.locale);
    response.headers.set("Vary", "Accept-Language, Cookie");
  }
  return response;
});
