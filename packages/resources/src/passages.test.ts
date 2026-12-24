import { describe, expect, it } from "vitest";
import { dailyReadingDay } from "./data/passages.ts";

const DAY_MS = 86_400_000;

describe("dailyReadingDay", () => {
  it("repeats every 365 days and changes at midnight UTC", () => {
    const start = Date.UTC(2026, 0, 1);
    expect(dailyReadingDay(new Date(start + 365 * DAY_MS))).toBe(
      dailyReadingDay(new Date(start)),
    );
    expect(dailyReadingDay(new Date(start + DAY_MS - 1))).toBe(
      dailyReadingDay(new Date(start)),
    );
    expect(dailyReadingDay(new Date(start + DAY_MS))).toBe(
      dailyReadingDay(new Date(start)) + 1,
    );
  });

  it("is always within 1 to 365", () => {
    const start = Date.UTC(2026, 0, 1);
    for (let i = 0; i < 800; i++) {
      const day = dailyReadingDay(new Date(start + i * DAY_MS));
      expect(day).toBeGreaterThanOrEqual(1);
      expect(day).toBeLessThanOrEqual(365);
    }
  });
});
