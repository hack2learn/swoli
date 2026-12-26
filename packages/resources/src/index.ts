import type { AddictionSlug } from "@swoli/db";
import { HELPLINES } from "./data/helplines.ts";
import { LIBRARY } from "./data/library.ts";
import { PODCASTS } from "./data/podcasts.ts";
import { PROGRAMS } from "./data/programs.ts";
import { TOOLS } from "./data/tools.ts";
import { EMERGENCY_NUMBERS } from "./emergency.ts";
import type { Resource, ResourceType } from "./types.ts";

export * from "./types.ts";
export { EMERGENCY_NUMBERS, emergencyFor } from "./emergency.ts";
export { OVERDOSE } from "./overdose.ts";
export {
  HEALTH_TOPICS,
  findHealthTopic,
  healthTopicsFor,
  type HealthTopicSpec,
} from "./health-topics.ts";
export {
  COPING_GUIDES,
  THERAPIES,
  copingGuidesFor,
  findCopingGuide,
  therapiesFor,
  type CopingGuide,
  type Therapy,
} from "./coping.ts";
export {
  ACTIVITIES,
  ACTIVITY_CATEGORIES,
  ACTIVITY_CITIES,
  ACTIVITY_ORG_TYPES,
  activityAreas,
  activityPriceBand,
  activitiesInCity,
  findActivityCity,
  type Activity,
  type ActivityAudience,
  type ActivityCategory,
  type ActivityCity,
  type ActivityOrgType,
  type ActivityPrice,
  type ActivityPriceBand,
  type Borough,
} from "./activities.ts";
export { firstParagraphPreview, htmlToText, sanitizeHtml } from "./sanitize.ts";
export { splitReflection } from "./reflection.ts";
export {
  EVENTS,
  forTopic,
  boroughOf,
  upcomingEvents,
  type EventKind,
  type SoberEvent,
} from "./events.ts";
export {
  localDate,
  localDayNumber,
  localDayParts,
  resolveTimeZone,
} from "./timezone.ts";
export {
  PASSAGES,
  PASSAGE_SOURCE,
  passageForDay,
  dailyReadingDay,
  type Passage,
} from "./data/passages.ts";

export const RESOURCES: readonly Resource[] = [
  ...HELPLINES,
  ...PROGRAMS,
  ...LIBRARY,
  ...TOOLS,
  ...PODCASTS,
];

export { localized } from "./localized.ts";

export function appliesTo(resource: Resource, country: string | null): boolean {
  return (
    resource.countries.includes("*") ||
    (country != null && resource.countries.includes(country))
  );
}

const byOrder = (a: Resource, b: Resource) =>
  (a.order ?? 100) - (b.order ?? 100) || a.name.localeCompare(b.name);

/** Entries for one country come before those for everywhere. */
const countryFirst = (country: string | null) => (a: Resource, b: Resource) => {
  const rank = (r: Resource) =>
    country && r.countries.includes(country) ? 0 : 1;
  return rank(a) - rank(b) || byOrder(a, b);
};

export interface Filter {
  type?: ResourceType | ResourceType[];
  country?: string | null;
  topic?: AddictionSlug | null;
  language?: string | null;
  audience?: "recovery" | "family" | null;
}

/** Resources matching a filter, the most local first. */
export function findResources(filter: Filter = {}): Resource[] {
  const types = filter.type ? [filter.type].flat() : null;
  return RESOURCES.filter((r) => {
    if (types && !types.includes(r.type)) return false;
    if (filter.country !== undefined && !appliesTo(r, filter.country))
      return false;
    if (filter.topic && r.topics !== "all" && !r.topics.includes(filter.topic))
      return false;
    if (filter.language && !r.languages.includes(filter.language)) return false;
    if (
      filter.audience &&
      r.audience !== "both" &&
      r.audience !== filter.audience
    )
      return false;
    return true;
  }).sort(countryFirst(filter.country ?? null));
}

/** Lines for the Help now page: crisis lines first, then addiction helplines, then worldwide directories. */
export function helplinesFor(country: string | null): {
  crisis: Resource[];
  addiction: Resource[];
  elsewhere: Resource[];
} {
  const local = HELPLINES.filter(
    (r) => country != null && r.countries.includes(country),
  );
  const elsewhere = HELPLINES.filter((r) => r.countries.includes("*")).sort(
    byOrder,
  );
  return {
    crisis: local.filter((r) => r.crisis).sort(byOrder),
    addiction: local.filter((r) => !r.crisis).sort(byOrder),
    elsewhere,
  };
}

/** The daily readings for the "Today's readings" strip. */
export function dailyReadings(): Resource[] {
  return RESOURCES.filter((r) => r.type === "daily").sort(byOrder);
}

/** Every country we have a helpline, emergency number or local resource for. */
export function countriesWithData(): string[] {
  const codes = new Set<string>(EMERGENCY_NUMBERS.map((e) => e.country));
  for (const r of RESOURCES)
    for (const c of r.countries) if (c !== "*") codes.add(c);
  return [...codes].sort();
}

export function isCountryCode(value: unknown): value is string {
  return typeof value === "string" && /^[A-Z]{2}$/.test(value);
}

export * from "./activity-filters.ts";
