export const PAGE_SIZES = [25, 50, 100] as const;
export const DEFAULT_PAGE_SIZE = 25;

export interface Paging {
  /** Meetings per page. */
  size: number;
  /** 1-based page number. */
  page: number;
}

/** Reads the page size and page number from a URL. Anything unexpected falls back to the defaults. */
export function parsePaging(params: URLSearchParams): Paging {
  const size = Number(params.get("n"));
  const page = Number(params.get("page"));
  return {
    size: (PAGE_SIZES as readonly number[]).includes(size)
      ? size
      : DEFAULT_PAGE_SIZE,
    page: Number.isInteger(page) && page >= 1 && page <= 10_000 ? page : 1,
  };
}

export function pageCount(total: number, size: number): number {
  return Math.max(1, Math.ceil(total / size));
}

/** The meetings shown on a page, as "from" and "to" (1-based, inclusive). */
export function pageRange(
  page: number,
  size: number,
  total: number,
): { from: number; to: number } {
  if (total === 0) return { from: 0, to: 0 };
  const from = (page - 1) * size + 1;
  return { from, to: Math.min(page * size, total) };
}

/**
 * Which page links to show: the first and last page and a few around the current one, with "…" where pages are
 * skipped. For 12 pages on page 6: 1 … 5 6 7 … 12.
 */
export function pageWindow(
  page: number,
  pages: number,
  around = 1,
): (number | "…")[] {
  const wanted = new Set<number>([1, pages]);
  for (let p = page - around; p <= page + around; p++)
    if (p >= 1 && p <= pages) wanted.add(p);

  const out: (number | "…")[] = [];
  let previous = 0;
  for (const p of [...wanted].sort((a, b) => a - b)) {
    if (p - previous === 2) out.push(previous + 1);
    else if (p - previous > 2) out.push("…");
    out.push(p);
    previous = p;
  }
  return out;
}

/** The same address with another page (and optionally page size), keeping every other setting. */
export function pageHref(url: URL, page: number, size?: number): string {
  const params = new URLSearchParams(url.search);
  if (size != null) {
    if (size === DEFAULT_PAGE_SIZE) params.delete("n");
    else params.set("n", String(size));
  }
  if (page <= 1) params.delete("page");
  else params.set("page", String(page));
  const query = params.toString();
  return `${url.pathname}${query ? `?${query}` : ""}`;
}
