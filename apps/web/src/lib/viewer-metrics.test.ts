import { describe, expect, it } from "vitest";
import { pageViewLog, viewerCountry } from "./viewer-metrics.ts";

const withCountry = (value: string) =>
  new Headers({ "cloudfront-viewer-country": value });

describe("viewerCountry", () => {
  it("reads a two-letter uppercase country code", () => {
    expect(viewerCountry(withCountry("AB"))).toBe("AB");
  });

  it("falls back to XX when the header is missing", () => {
    expect(viewerCountry(new Headers())).toBe("XX");
  });

  it("rejects anything that is not a two-letter uppercase code", () => {
    for (const value of ["ab", "ABC", "A1", "<script>"]) {
      expect(viewerCountry(withCountry(value))).toBe("XX");
    }
  });
});

describe("pageViewLog", () => {
  it("emits one embedded metric per page view with only the country", () => {
    const line = JSON.parse(pageViewLog("DE"));
    expect(line._aws.CloudWatchMetrics[0].Namespace).toBe("Swoli/Web");
    expect(line.Country).toBe("DE");
    expect(line.PageViews).toBe(1);
    expect(line).not.toHaveProperty("ip");
    expect(line).not.toHaveProperty("userAgent");
    expect(line).not.toHaveProperty("userId");
  });
});
