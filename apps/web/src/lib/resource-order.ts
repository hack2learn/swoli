// Sort helpers for resource lists. Both return new arrays; inputs are not mutated.

export function byTitle<T extends { title: string }>(
  items: T[],
  locale: string,
): T[] {
  return [...items].sort((a, b) => a.title.localeCompare(b.title, locale));
}

// Resources for the visitor's country come first; each group is alphabetical.
export function byCountryThenName<
  T extends { name: string; countries: string[] },
>(items: T[], country: string | null | undefined, locale: string): T[] {
  const rank = (r: T) => (country && r.countries.includes(country) ? 0 : 1);
  return [...items].sort(
    (a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name, locale),
  );
}
