/** Sober date helpers. Dates are "YYYY-MM-DD" strings; no imports, so any runtime can use this. */

export const localIsoDate = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

// UTC arithmetic, so daylight saving never shifts a count.
const utc = (date: string) => {
  const [y, m, d] = date.split("-").map(Number);
  return Date.UTC(y!, m! - 1, d!);
};

/** The sober date is day 1. Null when the date is still in this device's future. */
export function soberDays(date: string, now = new Date()): number | null {
  const days = (utc(localIsoDate(now)) - utc(date)) / 86_400_000 + 1;
  return days < 1 ? null : days;
}

export function soberText(days: number, locale: string): string {
  if (locale === "es")
    return days === 1 ? "1 día de sobriedad" : `${days} días de sobriedad`;
  return days === 1 ? "1 day sober" : `${days} days sober`;
}

/** Today in UTC+14, so nobody's local "today" is rejected by a UTC server. */
export const maxSoberDate = (now = new Date()): string =>
  new Date(now.getTime() + 14 * 3_600_000).toISOString().slice(0, 10);

/** Null means no date; undefined means the input is invalid. */
export function parseSoberDate(
  input: unknown,
  now = new Date(),
): string | null | undefined {
  if (input === undefined || input === null || input === "") return null;
  if (typeof input !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(input))
    return undefined;
  const time = utc(input);
  if (new Date(time).toISOString().slice(0, 10) !== input) return undefined;
  if (input < "1900-01-01" || input > maxSoberDate(now)) return undefined;
  return input;
}
