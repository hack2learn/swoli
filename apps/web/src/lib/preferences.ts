import { isAddictionSlug, type AddictionSlug } from "@swoli/db";

export const ADDICTION_COOKIE = "swoli_addiction";

/** Returns the addiction from a cookie value, or null if it is missing or not a known slug. */
export function parseAddictionCookie(
  value: string | undefined,
): AddictionSlug | null {
  return isAddictionSlug(value) ? value : null;
}

/** Only allow redirects to paths on this site. */
export function safeNextPath(next: unknown): string {
  if (typeof next !== "string") return "/";
  if (!next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\"))
    return "/";
  return next;
}
