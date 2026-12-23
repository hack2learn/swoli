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
  /** Wait between pages, when the site's robots.txt asks for one. */
  crawlDelayMs?: number;
}

const NEW_YORK_AA = {
  addiction: "alcohol",
  city: "new-york",
  region: "NY",
  countryCode: "us",
} as const;

/** WordPress sites running The Events Calendar. Another feed or topic is one more entry. */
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
];
