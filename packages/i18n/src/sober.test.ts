import { describe, expect, it } from "vitest";
import {
  maxSoberDate,
  parseSoberDate,
  soberCheer,
  soberDays,
  soberText,
} from "./sober.ts";

const now = new Date(2026, 2, 1, 12);

describe("soberDays", () => {
  it("counts the sober date as day 0", () => {
    expect(soberDays("2026-03-01", now)).toBe(0);
    expect(soberDays("2026-02-28", now)).toBe(1);
    expect(soberDays("2026-03-02", now)).toBeNull();
  });

  it("is exact over a year and across daylight saving changes", () => {
    expect(soberDays("2025-03-01", now)).toBe(365);
    expect(soberDays("2026-03-07", new Date(2026, 2, 9, 0, 30))).toBe(2);
    expect(soberDays("2026-10-31", new Date(2026, 10, 2, 23, 30))).toBe(2);
  });
});

describe("parseSoberDate", () => {
  it("accepts no date and valid dates", () => {
    expect(parseSoberDate("", now)).toBeNull();
    expect(parseSoberDate(null, now)).toBeNull();
    expect(parseSoberDate("1900-01-01", now)).toBe("1900-01-01");
    expect(parseSoberDate(maxSoberDate(now), now)).toBe(maxSoberDate(now));
  });

  it("rejects impossible, ancient, future and non-string input", () => {
    const tooLate = maxSoberDate(new Date(now.getTime() + 86_400_000));
    for (const bad of ["2026-02-30", "1899-12-31", "abc", 5, tooLate])
      expect(parseSoberDate(bad, now)).toBeUndefined();
  });
});

describe("soberText", () => {
  it("handles singular and plural in both languages", () => {
    expect(soberText(1, "en")).toBe("1 day sober");
    expect(soberText(2, "en")).toBe("2 days sober");
    expect(soberText(1, "es")).toBe("1 día de sobriedad");
    expect(soberText(2, "es")).toBe("2 días de sobriedad");
    expect(soberText(0, "en")).toBe("0 days sober");
    expect(soberText(0, "es")).toBe("0 días de sobriedad");
  });
});

describe("soberCheer", () => {
  it("changes message exactly at each milestone, in both languages", () => {
    for (const locale of ["en", "es"]) {
      for (const day of [1, 7, 30, 90, 365])
        expect(soberCheer(day, locale)).not.toBe(soberCheer(day - 1, locale));
      expect(soberCheer(5000, locale)).toBe(soberCheer(365, locale));
    }
    expect(soberCheer(0, "es")).not.toBe(soberCheer(0, "en"));
  });
});
