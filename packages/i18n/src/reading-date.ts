import type { Locale } from "./locales.ts";

// English ordinal suffix. Only "en" gets one; other locales use their own day-month order.
const ordinal = (n: number): string => {
  if (n % 100 >= 11 && n % 100 <= 13) return "th";
  return (
    ({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[n % 10] ?? "th"
  );
};

/** "2026-12-24" becomes "December 24th" in English and "24 de diciembre" in Spanish. UTC calendar date, no year. */
export function formatReadingDate(locale: Locale, iso: string): string {
  const date = new Date(`${iso}T00:00:00Z`);
  const text = new Intl.DateTimeFormat(locale, {
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  }).format(date);
  return locale === "en" ? `${text}${ordinal(date.getUTCDate())}` : text;
}
