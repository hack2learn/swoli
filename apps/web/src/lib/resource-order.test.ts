import { describe, expect, it } from "vitest";
import { byCountryThenName, byTitle } from "./resource-order.ts";

describe("byCountryThenName", () => {
  it("puts the visitor's country first, then alphabetical", () => {
    const items = [
      { name: "Zeta", countries: ["GB"] },
      { name: "Beta", countries: ["US"] },
      { name: "Alpha", countries: ["GB"] },
    ];
    const sorted = byCountryThenName(items, "US", "en");
    expect(sorted.map((i) => i.name)).toEqual(["Beta", "Alpha", "Zeta"]);
    expect(items.map((i) => i.name)).toEqual(["Zeta", "Beta", "Alpha"]);
  });
});

describe("byTitle", () => {
  it("sorts by title without mutating the input", () => {
    const items = [{ title: "Podcasts" }, { title: "Daily readings" }];
    expect(byTitle(items, "en").map((i) => i.title)).toEqual([
      "Daily readings",
      "Podcasts",
    ]);
    expect(items[0].title).toBe("Podcasts");
  });
});
