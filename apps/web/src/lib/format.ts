import type { Locale } from "../i18n/index.ts";

/** Sunday = 0. Uses the visitor's language, so no day names have to be translated by hand. */
export function weekdayName(
  locale: Locale,
  weekday: number,
  style: "long" | "short" = "long",
): string {
  // 2023-01-01 was a Sunday.
  return new Intl.DateTimeFormat(locale, {
    weekday: style,
    timeZone: "UTC",
  }).format(new Date(Date.UTC(2023, 0, 1 + weekday)));
}

/** "10:30" becomes "10:30 AM" or "10:30" depending on the language. */
export function formatTime(locale: Locale, time: string): string {
  const [h, m] = time.split(":").map(Number);
  return new Intl.DateTimeFormat(locale, {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(1970, 0, 1, h, m)));
}

export function formatDate(locale: Locale, iso: string): string {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(new Date(iso));
}

export function formatMonthDay(locale: Locale, iso: string): string {
  return new Intl.DateTimeFormat(locale, {
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${iso}T00:00:00Z`));
}

const MILE_REGIONS = new Set(["us", "gb", "lr", "mm"]);

/** Miles for visitors whose browser says US, UK, Liberia or Myanmar; kilometres for everyone else. */
export function distanceUnit(
  acceptLanguage: string | null | undefined,
): "mi" | "km" {
  const first = acceptLanguage?.split(",")[0]?.trim().toLowerCase() ?? "";
  const [language, region] = first.split(/[-_]/);
  if (region) return MILE_REGIONS.has(region) ? "mi" : "km";
  return language === "en" ? "mi" : "km";
}

export function formatDistance(
  locale: Locale,
  km: number,
  unit: "mi" | "km",
): string {
  const value = unit === "mi" ? km * 0.621371 : km;
  const text = new Intl.NumberFormat(locale, {
    maximumFractionDigits: value < 10 ? 1 : 0,
  }).format(value);
  return `${text} ${unit}`;
}

/** The web address of a source, without "https://" or "www.". */
export function hostLabel(url: string | null): string | null {
  if (!url) return null;
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

/** "es" becomes "Spanish" or "español" depending on the visitor's language. Unknown codes are shown as they are. */
export function languageName(locale: Locale, code: string): string {
  try {
    return (
      new Intl.DisplayNames([locale], { type: "language" }).of(code) ?? code
    );
  } catch {
    return code;
  }
}

/** The languages a visitor uses: the site's language plus those in their browser settings. */
export function visitorLanguages(
  acceptLanguage: string | null | undefined,
  locale: Locale,
): Set<string> {
  const codes = new Set<string>([locale]);
  for (const part of acceptLanguage?.split(",") ?? []) {
    const primary = part.split(";")[0].trim().toLowerCase().split(/[-_]/)[0];
    if (/^[a-z]{2,3}$/.test(primary)) codes.add(primary);
  }
  return codes;
}
