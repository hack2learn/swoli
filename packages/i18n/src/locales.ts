// Add a language: create messages/<code>.ts (copy en.ts), add a flag file at
// public/images/flags/<flag>.svg, then add one entry here. `flag` is a country code.
export const LOCALES = [
  { code: "en", nativeName: "English", dir: "ltr", flag: "us" },
  { code: "es", nativeName: "Español", dir: "ltr", flag: "es" },
] as const;

export type Locale = (typeof LOCALES)[number]["code"];
export type Direction = "ltr" | "rtl";

export const DEFAULT_LOCALE: Locale = "en";
export const LANG_COOKIE = "swoli_lang";

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && LOCALES.some((l) => l.code === value);
}

export function localeFlag(locale: Locale): string {
  return `/images/flags/${LOCALES.find((l) => l.code === locale)?.flag}.svg`;
}

export function localeDirection(locale: Locale): Direction {
  return LOCALES.find((l) => l.code === locale)?.dir ?? "ltr";
}

/** Reads the language list from an Accept-Language header, best first. Malformed entries are ignored. */
export function parseAcceptLanguage(
  header: string | null | undefined,
): string[] {
  if (!header) return [];

  return header
    .split(",")
    .map((part, index) => {
      const [tag, ...params] = part.trim().split(";");
      const q = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
      const quality = q ? Number(q.slice(2)) : 1;
      return { tag: tag.trim().toLowerCase(), quality, index };
    })
    .filter(
      (entry) =>
        entry.tag &&
        entry.tag !== "*" &&
        Number.isFinite(entry.quality) &&
        entry.quality > 0,
    )
    .sort((a, b) => b.quality - a.quality || a.index - b.index)
    .map((entry) => entry.tag);
}

/**
 * Picks the visitor's language: an explicit choice (cookie) wins, then the browser's language
 * (matching on the primary subtag, so es-MX gives es), then the default.
 */
export function negotiateLocale(
  acceptLanguage: string | null | undefined,
  cookieValue?: string,
): Locale {
  if (isLocale(cookieValue)) return cookieValue;

  for (const tag of parseAcceptLanguage(acceptLanguage)) {
    const primary = tag.split("-")[0];
    if (isLocale(primary)) return primary;
  }
  return DEFAULT_LOCALE;
}

/** Splits "/es/about" into the locale and the rest ("/about"). Returns null for the locale if there is no valid prefix. */
export function splitLocale(pathname: string): {
  locale: Locale | null;
  path: string;
} {
  const match = pathname.match(/^\/([^/]+)(\/.*)?$/);
  if (match && isLocale(match[1])) {
    return { locale: match[1], path: match[2] || "/" };
  }
  return { locale: null, path: pathname || "/" };
}

/** Builds a URL path in a language: localePath("es", "/about") gives "/es/about". The default language has no prefix. */
export function localePath(locale: Locale, path = "/"): string {
  const clean = path.startsWith("/") ? path : `/${path}`;
  if (locale === DEFAULT_LOCALE) return clean;
  return clean === "/" ? `/${locale}/` : `/${locale}${clean}`;
}
