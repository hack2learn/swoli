/** Sober date helpers. Dates are "YYYY-MM-DD" strings; no imports, so any runtime can use this. */

export const localIsoDate = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

// UTC arithmetic, so daylight saving never shifts a count.
const utc = (date: string) => {
  const [y, m, d] = date.split("-").map(Number);
  return Date.UTC(y!, m! - 1, d!);
};

/** Full days since the sober date, so that date is 0. Null when it is still in this device's future. */
export function soberDays(date: string, now = new Date()): number | null {
  const days = (utc(localIsoDate(now)) - utc(date)) / 86_400_000;
  return days < 0 ? null : days;
}

export function soberText(days: number, locale: string): string {
  if (locale === "es")
    return days === 1 ? "1 día de sobriedad" : `${days} días de sobriedad`;
  return days === 1 ? "1 day sober" : `${days} days sober`;
}

// [first day of the tier, English, Spanish], highest first.
const CHEERS = [
  [
    365,
    "Over a year of showing up for yourself. Amazing! 🏆",
    "Más de un año cuidando de ti. ¡Increíble! 🏆",
  ],
  [
    90,
    "Look how far you've come. Keep shining! 🌟",
    "Mira lo lejos que has llegado. ¡Sigue brillando! 🌟",
  ],
  [
    30,
    "More than a month strong. You're on a roll! 🚀",
    "Más de un mes con fuerza. ¡Vas con todo! 🚀",
  ],
  [
    7,
    "A week and counting. You've got this! 💪",
    "Ya pasaste la primera semana. ¡Tú puedes! 💪",
  ],
  [
    1,
    "Every day is a win. Keep going! 🌱",
    "Cada día es un triunfo. ¡Sigue así! 🌱",
  ],
  [
    0,
    "Day one takes courage. We're cheering for you! 🎉",
    "El primer día requiere valor. ¡Te apoyamos! 🎉",
  ],
] as const;

/** An encouraging line for the account page. `days` is 0 or more, as soberDays returns it. */
export function soberCheer(days: number, locale: string): string {
  const [, en, es] = CHEERS.find(([from]) => days >= from)!;
  return locale === "es" ? es : en;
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
