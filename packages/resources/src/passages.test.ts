import { describe, expect, it } from "vitest";
import { dailyReadingDay, passageForDay } from "./data/passages.ts";
import { resolveTimeZone } from "./timezone.ts";

describe("timezone day rollover", () => {
  const NY = "America/New_York";
  it("changes the reading at midnight in the zone, not UTC", () => {
    const before = dailyReadingDay(new Date("2026-12-08T04:59:59Z"), NY);
    expect(before).toBe(dailyReadingDay(new Date("2026-12-07T12:00:00Z"), NY));
    expect(dailyReadingDay(new Date("2026-12-08T05:00:00Z"), NY)).toBe(
      before + 1,
    );
  });
  it("changes the passage at midnight in the zone", () => {
    expect(passageForDay(new Date("2026-12-08T05:00:00Z"), NY).id).not.toBe(
      passageForDay(new Date("2026-12-08T04:59:59Z"), NY).id,
    );
  });
  it("defaults to UTC when no zone is given", () => {
    const d = new Date("2026-12-08T04:59:59Z");
    expect(dailyReadingDay(d)).toBe(dailyReadingDay(d, "UTC"));
  });
  it("resolves invalid or missing zones to UTC", () => {
    expect(resolveTimeZone("Not/AZone")).toBe("UTC");
    expect(resolveTimeZone(undefined)).toBe("UTC");
    expect(resolveTimeZone("")).toBe("UTC");
    expect(resolveTimeZone("Asia/Tokyo")).toBe("Asia/Tokyo");
  });
});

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
