import { describe, expect, it } from "vitest";
import { RESOURCE_CATEGORIES, findCategory } from "./resource-categories.ts";
import { filterQuery, parseResourceView } from "./resource-view.ts";
import { RESOURCES, type ResourceType } from "@swoli/resources";

const view = (
  qs: string,
  saved: string | null = null,
  accept: string | null = null,
) => parseResourceView(new URLSearchParams(qs), saved, accept);

describe("categories", () => {
  it("cover every kind of entry exactly once", () => {
    const covered = RESOURCE_CATEGORIES.flatMap((c) => c.types);
    const used = new Set<ResourceType>(RESOURCES.map((r) => r.type));
    for (const type of used)
      expect(
        covered.filter((t) => t === type),
        type,
      ).toHaveLength(1);
    expect(new Set(covered).size).toBe(covered.length);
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
  it("shows everything when nothing is known", () => {
    expect(view("")).toEqual({
      country: null,
      countrySelect: "all",
      language: null,
      audience: null,
    });
  });

  it("uses the country in the address, the saved one, or a guess from the browser, in that order", () => {
    expect(view("country=gb", "MX", "es-ES").country).toBe("GB");
    expect(view("", "MX", "es-ES").country).toBe("MX");
    expect(view("", null, "es-ES").country).toBe("ES");
  });

  it('treats "all" as no country and "other" as worldwide only', () => {
    expect(view("country=all", "MX").country).toBeNull();
    expect(view("country=all", "MX").countrySelect).toBe("all");
    expect(view("country=other", "MX")).toMatchObject({
      country: null,
      countrySelect: "other",
    });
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
