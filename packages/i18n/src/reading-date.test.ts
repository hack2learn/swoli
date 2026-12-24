import { describe, expect, it } from "vitest";
import { formatReadingDate } from "./reading-date.ts";

describe("formatReadingDate", () => {
  it("adds the English ordinal suffix", () => {
    expect(formatReadingDate("en", "2026-12-24")).toBe("December 24th");
    expect(formatReadingDate("en", "2026-12-21")).toBe("December 21st");
    expect(formatReadingDate("en", "2026-12-22")).toBe("December 22nd");
    expect(formatReadingDate("en", "2026-12-23")).toBe("December 23rd");
    expect(formatReadingDate("en", "2026-12-01")).toBe("December 1st");
    expect(formatReadingDate("en", "2026-12-31")).toBe("December 31st");
  });

  it("uses th for the 11th to 13th", () => {
    expect(formatReadingDate("en", "2026-12-11")).toBe("December 11th");
    expect(formatReadingDate("en", "2026-12-12")).toBe("December 12th");
    expect(formatReadingDate("en", "2026-12-13")).toBe("December 13th");
  });

  it("keeps Spanish day-month order without a suffix", () => {
    expect(formatReadingDate("es", "2026-12-24")).toBe("24 de diciembre");
  });
});
