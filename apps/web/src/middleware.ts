import { timingSafeEqual } from "node:crypto";
import { defineMiddleware } from "astro:middleware";
import { ADDICTION_COOKIE, parseAddictionCookie } from "./lib/preferences.ts";

const SECURITY_HEADERS: Record<string, string> = {
  "Strict-Transport-Security": "max-age=63072000; includeSubDomains",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "no-referrer",
  "Permissions-Policy":
    "camera=(), microphone=(), geolocation=(self), interest-cohort=()",
  "Content-Security-Policy":
    "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; " +
    "frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
};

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

  context.locals.addiction = parseAddictionCookie(
    context.cookies.get(ADDICTION_COOKIE)?.value,
  );

  const response = await next();

  for (const [name, value] of Object.entries(SECURITY_HEADERS))
    response.headers.set(name, value);
  // Pages depend on the visitor's cookie, so they must never be shared between visitors.
  if (response.headers.get("content-type")?.startsWith("text/html")) {
    response.headers.set("Cache-Control", "private, no-cache");
  }
  return response;
});
