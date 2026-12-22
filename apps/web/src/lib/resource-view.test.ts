import { describe, expect, it } from "vitest";
import { RESOURCE_CATEGORIES, findCategory } from "./resource-categories.ts";
import { filterQuery, parseResourceView } from "./resource-view.ts";
import { RESOURCES, findResources, type ResourceType } from "@swoli/resources";

const view = (qs: string, saved: string | null = null) =>
  parseResourceView(new URLSearchParams(qs), saved);

describe("categories", () => {
  it("cover every kind of entry once, with daily readings under Reading too", () => {
    const covered = RESOURCE_CATEGORIES.flatMap((c) => c.types);
    const used = new Set<ResourceType>(RESOURCES.map((r) => r.type));
    for (const type of used)
      expect(
        covered.filter((t) => t === type),
        type,
      ).toHaveLength(type === "daily" ? 2 : 1);
    expect(findCategory("reading")!.types).toContain("daily");
  });

  it("have unique, address-safe slugs", () => {
    const slugs = RESOURCE_CATEGORIES.map((c) => c.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) expect(slug).toMatch(/^[a-z-]+$/);
  });

  it("are found by slug", () => {
    expect(findCategory("helplines")?.types).toEqual(["helpline"]);
    expect(findCategory("nope")).toBeUndefined();
    expect(findCategory(undefined)).toBeUndefined();
  });
});

describe("parseResourceView", () => {
  it("starts on the United States", () => {
    expect(view("")).toEqual({
      country: "US",
      countrySelect: "US",
      language: null,
      audience: null,
    });
  });

  it("uses the country in the address, then the saved one", () => {
    expect(view("country=gb", "MX").country).toBe("GB");
    expect(view("", "MX").country).toBe("MX");
  });

  it('shows everything for "all" and only worldwide entries for "other"', () => {
    expect(view("country=all", "MX")).toMatchObject({
      country: undefined,
      countrySelect: "all",
    });
    expect(view("country=other", "MX")).toMatchObject({
      country: null,
      countrySelect: "other",
    });
    expect(view("", "other")).toMatchObject({
      country: null,
      countrySelect: "other",
    });
  });

  it("ignores a country code that is not valid", () => {
    expect(view("country=<x>").country).toBe("US");
    expect(view("country=USA").country).toBe("US");
  });

  it("reads language and audience, ignoring anything unexpected", () => {
    expect(view("lang=es&for=family")).toMatchObject({
      language: "es",
      audience: "family",
    });
    expect(view("lang=zz&for=anyone")).toMatchObject({
      language: null,
      audience: null,
    });
  });
});

describe('what "other country" shows', () => {
  it("is only the worldwide entries", () => {
    const worldwide = findResources({ type: "helpline", country: null });
    expect(worldwide.length).toBeGreaterThan(0);
    expect(worldwide.every((r) => r.countries.includes("*"))).toBe(true);
  });

  it("is smaller than everything", () => {
    expect(findResources({ country: null }).length).toBeLessThan(
      findResources({}).length,
    );
  });
});

describe("filterQuery", () => {
  it("keeps only the filters", () => {
    expect(
      filterQuery(
        new URLSearchParams("country=MX&lang=es&for=family&x=1&page=2"),
      ),
    ).toBe("?country=MX&lang=es&for=family");
  });

  it("is empty when there are no filters", () => {
    expect(filterQuery(new URLSearchParams("x=1"))).toBe("");
  });
});
