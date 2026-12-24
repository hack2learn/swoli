import type { AddictionSlug } from "@swoli/db";

export interface EventSource {
  /** Stored as `events.source`; never rename one. */
  key: string;
  organization: string;
  addiction: AddictionSlug;
  /** An `ActivityCity` slug. */
  city: string;
  region: string;
  countryCode: string;
  baseUrl: string;
  /** Defaults to The Events Calendar REST feed. */
  feed?: "tribe" | "mayo";
  /** Titles that belong to another region and should not be stored under this city. */
  titleExclude?: RegExp;
  /** Wait between pages, when the site's robots.txt asks for one. */
  crawlDelayMs?: number;
}

const NEW_YORK_AA = {
  addiction: "alcohol",
  city: "new-york",
  region: "NY",
  countryCode: "us",
} as const;

const NEW_YORK_NA = {
  addiction: "narcotics",
  city: "new-york",
  region: "NY",
  countryCode: "us",
} as const;

/** WordPress event feeds: The Events Calendar by default, or Chicagoland NA's custom event type. */
export const EVENT_SOURCES: readonly EventSource[] = [
  {
    ...NEW_YORK_AA,
    key: "nassau",
    organization: "Nassau Intergroup",
    baseUrl: "https://nassauintergroup.org",
  },
  {
    ...NEW_YORK_AA,
    key: "suffolk",
    organization: "Suffolk Intergroup",
    baseUrl: "https://suffolkny-aa.org",
    crawlDelayMs: 30_000,
  },
  {
    ...NEW_YORK_AA,
    key: "rockland",
    organization: "Rockland County Intergroup",
    baseUrl: "https://rocklandnyaa.org",
  },
  {
    ...NEW_YORK_AA,
    key: "queens",
    organization: "Queens Intergroup",
    baseUrl: "https://queensaa.org",
  },
  {
    ...NEW_YORK_NA,
    key: "newyorkna",
    organization: "Greater New York Region of Narcotics Anonymous",
    baseUrl: "https://newyorkna.org",
    titleExclude: /^NJ\b/i,
  },
  {
    addiction: "narcotics",
    city: "chicago",
    region: "IL",
    countryCode: "us",
    key: "chicagona",
    organization: "Chicagoland Region of Narcotics Anonymous",
    baseUrl: "https://chicagona.org",
    feed: "mayo",
  },
];
