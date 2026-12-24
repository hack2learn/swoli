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
  feed?: "tribe" | "mayo" | "aaemass" | "houstonaa";
  /** Only keep in-person events whose venue is in this city; online events still come through. */
  venueCity?: RegExp;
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

const LOS_ANGELES_AA = {
  addiction: "alcohol",
  city: "los-angeles",
  region: "CA",
  countryCode: "us",
} as const;

const SAN_FRANCISCO_AA = {
  addiction: "alcohol",
  city: "san-francisco",
  region: "CA",
  countryCode: "us",
} as const;

const SAN_FRANCISCO_NA = {
  addiction: "narcotics",
  city: "san-francisco",
  region: "CA",
  countryCode: "us",
} as const;

const BOSTON_AA = {
  addiction: "alcohol",
  city: "boston",
  region: "MA",
  countryCode: "us",
} as const;

const BOSTON_NA = {
  addiction: "narcotics",
  city: "boston",
  region: "MA",
  countryCode: "us",
} as const;

const HOUSTON_NA = {
  addiction: "narcotics",
  city: "houston",
  region: "TX",
  countryCode: "us",
} as const;

const HOUSTON_AA = {
  addiction: "alcohol",
  city: "houston",
  region: "TX",
  countryCode: "us",
} as const;

/** WordPress event feeds: The Events Calendar, Chicagoland NA, or Area 30 AA. */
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
  {
    ...LOS_ANGELES_AA,
    key: "lacoaa",
    organization: "Los Angeles Central Office",
    baseUrl: "https://lacoaa.org/wp",
  },
  {
    ...SAN_FRANCISCO_AA,
    key: "aasfmarin",
    organization: "San Francisco and Marin Intergroup",
    baseUrl: "https://aasfmarin.org",
    venueCity: /^san francisco$/i,
  },
  {
    ...SAN_FRANCISCO_NA,
    key: "sfna",
    organization: "San Francisco Area of Narcotics Anonymous",
    baseUrl: "https://sfna.org",
    feed: "mayo",
  },
  {
    ...BOSTON_NA,
    key: "bostonareana",
    organization: "Boston Area of Narcotics Anonymous",
    baseUrl: "https://bostonareana.org",
  },
  {
    ...BOSTON_AA,
    key: "aaemass",
    organization: "Area 30 Eastern Massachusetts AA",
    baseUrl: "https://aaemass.org",
    feed: "aaemass",
  },
  {
    ...HOUSTON_NA,
    key: "houstonna",
    organization: "Houston Area of Narcotics Anonymous",
    baseUrl: "https://hascona.com",
  },
  {
    ...HOUSTON_AA,
    key: "houstonaa",
    organization: "Houston Intergroup AA",
    baseUrl: "https://aahouston.org",
    feed: "houstonaa",
  },
];
