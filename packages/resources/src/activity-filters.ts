import { localized } from "./localized.ts";
import {
  ACTIVITY_CATEGORIES,
  activityPriceBand,
  type Activity,
  type ActivityAudience,
  type ActivityCategory,
  type ActivityOrgType,
  type ActivityPrice,
  type ActivityPriceBand,
  type Borough,
} from "./activities.ts";

export const BOROUGHS: readonly Borough[] = [
  "manhattan",
  "brooklyn",
  "queens",
  "bronx",
  "staten-island",
];

export type CostBand = Exclude<ActivityPriceBand, "varies">;

export const COST_BANDS: readonly CostBand[] = [
  "free",
  "under-25",
  "25-to-75",
  "over-75",
];

/** Filters are kept in the address, so a filtered view can be shared and the back button works. */
export interface ActivityFilters {
  q: string;
  category: ActivityCategory | null;
  cost: CostBand | null;
  borough: Borough | null;
  area: string | null;
  /** Places that serve alcohol are hidden unless this is on. */
  alcohol: boolean;
}

export function parseActivityFilters(params: URLSearchParams): ActivityFilters {
  const category = params.get("category");
  const cost = params.get("cost");
  const borough = params.get("borough");
  return {
    q: (params.get("q") ?? "").trim().slice(0, 80),
    category: ACTIVITY_CATEGORIES.includes(category as ActivityCategory)
      ? (category as ActivityCategory)
      : null,
    cost: COST_BANDS.includes(cost as CostBand) ? (cost as CostBand) : null,
    borough: BOROUGHS.includes(borough as Borough)
      ? (borough as Borough)
      : null,
    area: (params.get("area") ?? "").trim() || null,
    alcohol: params.get("alcohol") === "1",
  };
}

/** Accent-insensitive, case-insensitive search, so "staten island" finds "Staten Island". */
function normalise(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase();
}

export function filterActivities(
  activities: readonly Activity[],
  filters: ActivityFilters,
  locale: string,
  bands: [number, number] = [25, 75],
): Activity[] {
  const query = normalise(filters.q);
  return activities.filter((activity) => {
    if (filters.category && activity.category !== filters.category)
      return false;
    if (
      filters.cost &&
      activityPriceBand(activity.price, bands) !== filters.cost
    ) {
      return false;
    }
    if (filters.borough && activity.borough !== filters.borough) return false;
    if (filters.area && activity.neighbourhood !== filters.area) return false;
    if (!filters.alcohol && activity.audience?.includes("has-alcohol"))
      return false;
    if (!query) return true;
    const haystack = normalise(
      [
        localized(activity.name, locale),
        activity.organization,
        localized(activity.summary, locale),
        activity.neighbourhood ?? "",
        activity.address ?? "",
        activity.where ? localized(activity.where, locale) : "",
      ].join(" "),
    );
    return haystack.includes(query);
  });
}

export function hasActivityFilters(filters: ActivityFilters): boolean {
  return Boolean(
    filters.q ||
    filters.category ||
    filters.cost ||
    filters.borough ||
    filters.area ||
    filters.alcohol,
  );
}

/** Turns a filter set back into a query string, leaving out empty values. */
export function activityFilterQuery(filters: ActivityFilters): string {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.category) params.set("category", filters.category);
  if (filters.cost) params.set("cost", filters.cost);
  if (filters.borough) params.set("borough", filters.borough);
  if (filters.area) params.set("area", filters.area);
  if (filters.alcohol) params.set("alcohol", "1");
  const query = params.toString();
  return query ? `?${query}` : "";
}

/**
 * A link that changes one filter and keeps the rest. Passing `null` removes that filter.
 */
export function activityHref(
  path: string,
  filters: ActivityFilters,
  patch: Partial<ActivityFilters>,
): string {
  const next: ActivityFilters = { ...filters, ...patch };
  return `${path}${activityFilterQuery(next)}`;
}

export interface MoneyFormat {
  currency: string;
  numberLocale: string;
}

const USD: MoneyFormat = { currency: "USD", numberLocale: "en-US" };

export function formatMoney(amount: number, format: MoneyFormat = USD): string {
  return new Intl.NumberFormat(format.numberLocale, {
    style: "currency",
    currency: format.currency,
    maximumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  }).format(amount);
}

/** How a city writes money, falling back to US dollars. */
export function cityMoneyFormat(city?: {
  currency: string;
  numberLocale: string;
}): MoneyFormat {
  return city
    ? { currency: city.currency, numberLocale: city.numberLocale }
    : USD;
}

export interface PriceLabels {
  free: string;
  suggested: string;
  varies: string;
  about: (amount: string) => string;
  from: (amount: string) => string;
  perMonth: string;
}

export function priceLabel(
  price: ActivityPrice,
  labels: PriceLabels,
  format: MoneyFormat = USD,
): string {
  if (price.kind === "free") return labels.free;
  if (price.kind === "suggested") return labels.suggested;
  if (price.kind === "varies") return labels.varies;
  const money = formatMoney(price.amount, format);
  const base =
    price.prefix === "about"
      ? labels.about(money)
      : price.prefix === "from"
        ? labels.from(money)
        : money;
  return price.unit === "month" ? `${base}${labels.perMonth}` : base;
}

export interface CategoryLabels {
  active: string;
  social: string;
  culture: string;
  outdoors: string;
  volunteering: string;
  mindfulness: string;
  food: string;
  creativity: string;
  fun: string;
}

export function categoryLabel(
  category: ActivityCategory,
  labels: CategoryLabels,
): string {
  return labels[category];
}

export interface OrgLabels {
  nonprofit: string;
  government: string;
  community: string;
  commercial: string;
}

export function orgTypeLabel(type: ActivityOrgType, labels: OrgLabels): string {
  return labels[type];
}

export interface AudienceLabels {
  "18-plus": string;
  "young-adults": string;
  wheelchair: string;
  spanish: string;
  "has-alcohol": string;
}

export function audienceLabel(
  audience: ActivityAudience,
  labels: AudienceLabels,
): string {
  return labels[audience];
}

/** "Checked 10 December 2026", in the visitor's language. */
export function checkedLabel(date: string, locale: string): string {
  const parsed = new Date(`${date}T12:00:00Z`);
  if (Number.isNaN(parsed.valueOf())) return date;
  return new Intl.DateTimeFormat(locale === "es" ? "es-ES" : "en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(parsed);
}

/** Sort places by distance from a coordinate. Returns array of {place, km}. */
export function sortByDistance<T extends { lat: number; lng: number }>(
  places: T[],
  from: { lat: number; lng: number },
): { place: T; km: number }[] {
  return places
    .map((place) => ({
      place,
      km: Math.hypot(place.lat - from.lat, place.lng - from.lng) * 111.2, // approx km per degree
    }))
    .sort((a, b) => a.km - b.km);
}
