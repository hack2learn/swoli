import type { AstroCookies } from "astro";
import { SESSION_COOKIE, sameOrigin } from "./auth.ts";
import type { AuthResult } from "./auth-actions.ts";

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json",
      "cache-control": "no-store",
      "x-robots-tag": "noindex",
    },
  });

const STATUS = {
  username: 400,
  password: 400,
  taken: 409,
  credentials: 401,
  recovery: 401,
  tooMany: 429,
  captcha: 400,
  soberDate: 400,
  generic: 500,
} as const;

export function setSessionCookie(
  cookies: AstroCookies,
  token: string,
  expiresAt: Date,
) {
  cookies.set(SESSION_COOKIE, token, {
    path: "/",
    httpOnly: true,
    secure: import.meta.env.PROD,
    sameSite: "lax",
    expires: expiresAt,
  });
}

/** A cookie-authenticated change must come from this site; Bearer requests carry no cookie. */
export function allowed(request: Request, url: URL): boolean {
  if (request.headers.get("authorization")?.startsWith("Bearer ")) return true;
  return sameOrigin(request, url);
}

/** Sign-in, sign-up and recovery have no session yet, so the app cannot send Bearer. A forged header here only enables login CSRF. */
export function allowedEntry(request: Request, url: URL): boolean {
  return request.headers.get("x-client") === "mobile" || allowed(request, url);
}

/** The JSON answer for the mobile app. The token is returned only to Bearer clients. */
export function authResponse(
  result: AuthResult,
  cookies: AstroCookies,
  request: Request,
) {
  if (!result.ok) return json({ error: result.error }, STATUS[result.error]);
  const mobile = request.headers.get("x-client") === "mobile";
  if (!mobile) setSessionCookie(cookies, result.token, result.expiresAt);
  return json({
    user: result.user,
    recoveryCodes: result.recoveryCodes,
    ...(mobile ? { token: result.token } : {}),
  });
}

export async function readBody(
  request: Request,
): Promise<Record<string, unknown>> {
  try {
    const body = await request.json();
    return body && typeof body === "object"
      ? (body as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}
