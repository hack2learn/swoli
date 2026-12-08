import { RESOURCES } from "@swoli/resources";
import { resolveCountry } from "./country.ts";

export interface ResourceView {
  /** Show only what applies to this country (plus worldwide entries), or everything when null. */
  country: string | null;
  /** What the country menu should show: "all", a country code, or "other". */
  countrySelect: string;
  language: string | null;
  audience: "recovery" | "family" | null;
}

/**
 * Reads the filters from the address: country (a code, "other" or "all"), language and audience. Without a
 * country in the address, the saved choice or a guess from the browser language is used; with nothing to go
 * on, every country is shown.
 */
export function parseResourceView(
  params: URLSearchParams,
  savedCountry: string | null,
  acceptLanguage: string | null,
): ResourceView {
  const asked = params.get("country");
  const resolved = resolveCountry({
    param: asked === "all" ? null : asked,
    cookie: savedCountry,
    acceptLanguage,
  });
  const everywhere =
    asked === "all" ||
    (resolved.country === null && resolved.source === "none");

  const known = new Set(RESOURCES.flatMap((r) => r.languages));
  const lang = params.get("lang");
  const forWho = params.get("for");

  return {
    country: everywhere ? null : resolved.country,
    countrySelect: everywhere ? "all" : (resolved.country ?? "other"),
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
