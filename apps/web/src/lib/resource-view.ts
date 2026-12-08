import { RESOURCES } from "@swoli/resources";
import { OTHER_COUNTRY, parseCountryChoice } from "./country.ts";

/** Used on the Resources page until the visitor picks a country. */
export const DEFAULT_RESOURCE_COUNTRY = "US";

export interface ResourceView {
  /**
   * Which entries to show: a country code (that country plus worldwide entries), null ("another country":
   * worldwide entries only), or undefined (everything).
   */
  country: string | null | undefined;
  /** What the country menu should show: "all", a country code, or "other". */
  countrySelect: string;
  language: string | null;
  audience: "recovery" | "family" | null;
}

/**
 * Reads the filters from the address: country (a code, "other" or "all"), language and audience. Without a
 * country in the address, the country the visitor chose before is used, and failing that the United States.
 * The Resources page does not guess a country from the browser (Help now does, because the right local
 * number matters most there).
 */
export function parseResourceView(
  params: URLSearchParams,
  savedCountry: string | null,
): ResourceView {
  const asked = params.get("country");
  let country: string | null | undefined;
  if (asked === "all") {
    country = undefined;
  } else {
    const choice =
      parseCountryChoice(asked) ?? parseCountryChoice(savedCountry);
    country =
      choice === OTHER_COUNTRY ? null : (choice ?? DEFAULT_RESOURCE_COUNTRY);
  }

  const known = new Set(RESOURCES.flatMap((r) => r.languages));
  const lang = params.get("lang");
  const forWho = params.get("for");

  return {
    country,
    countrySelect:
      country === undefined ? "all" : country === null ? "other" : country,
    language: lang && known.has(lang) ? lang : null,
    audience: forWho === "family" || forWho === "recovery" ? forWho : null,
  };
}

/** Keeps the filters in the address when moving between categories. */
export function filterQuery(params: URLSearchParams): string {
  const kept = new URLSearchParams();
  for (const key of ["country", "lang", "for"]) {
    const value = params.get(key);
    if (value) kept.set(key, value);
  }
  const query = kept.toString();
  return query ? `?${query}` : "";
}
