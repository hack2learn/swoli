import { countriesWithData } from "@swoli/resources";
import { parseAcceptLanguage } from "../i18n/locales.ts";

export const COUNTRY_COOKIE = "swoli_country";

/** Saved when someone says their country is not in the list, so we stop guessing. */
export const OTHER_COUNTRY = "other";

/** A country code (US, MX) or "other"; anything else is ignored. */
export function parseCountryChoice(
  value: string | null | undefined,
): string | null {
  if (!value) return null;
  const upper = value.toUpperCase();
  if (/^[A-Z]{2}$/.test(upper)) return upper;
  return value === OTHER_COUNTRY ? OTHER_COUNTRY : null;
}

/**
 * Guesses a country from the region in the browser's language ("es-MX" gives MX). Only countries we have
 * something for count. This reads one header the browser already sends; it never looks at the visitor's
 * location or address.
 */
export function countryFromLanguages(
  acceptLanguage: string | null | undefined,
  known: ReadonlySet<string> = new Set(countriesWithData()),
): string | null {
  for (const tag of parseAcceptLanguage(acceptLanguage)) {
    // The region is the last two-letter part: "en-gb", "zh-hans-cn".
    const region = tag
      .split("-")
      .slice(1)
      .reverse()
      .find((part) => /^[a-z]{2}$/.test(part))
      ?.toUpperCase();
    if (region && known.has(region)) return region;
  }
  return null;
}

export interface ResolvedCountry {
  /** A country code, or null for "not known / another country". */
  country: string | null;
  source: "asked" | "chosen" | "guessed" | "none";
}

/**
 * Decides which country's numbers to show: the one in the address (so a link can be shared), then the saved
 * choice, then a guess from the browser's language.
 */
export function resolveCountry(input: {
  param?: string | null;
  cookie?: string | null;
  acceptLanguage?: string | null;
  known?: ReadonlySet<string>;
}): ResolvedCountry {
  for (const [value, source] of [
    [input.param, "asked"],
    [input.cookie, "chosen"],
  ] as const) {
    const choice = parseCountryChoice(value);
    if (choice === OTHER_COUNTRY) return { country: null, source };
    if (choice) return { country: choice, source };
  }
  const guess = countryFromLanguages(input.acceptLanguage, input.known);
  return guess
    ? { country: guess, source: "guessed" }
    : { country: null, source: "none" };
}

/** Country names in the visitor's language, sorted, for a menu. */
export function countryOptions(
  locale: string,
  codes: readonly string[] = countriesWithData(),
): { code: string; name: string }[] {
  let names: Intl.DisplayNames | null = null;
  try {
    names = new Intl.DisplayNames([locale], { type: "region" });
  } catch {
    names = null;
  }
  return codes
    .map((code) => ({ code, name: names?.of(code) ?? code }))
    .sort((a, b) => a.name.localeCompare(b.name, locale));
}

export function countryName(locale: string, code: string): string {
  try {
    return new Intl.DisplayNames([locale], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}
