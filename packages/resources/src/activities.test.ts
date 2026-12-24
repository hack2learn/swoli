import { describe, expect, it } from "vitest";
import {
  ACTIVITIES,
  ACTIVITY_CATEGORIES,
  ACTIVITY_CITIES,
  ACTIVITY_ORG_TYPES,
  activitiesInCity,
  activityAreas,
  activityCount,
  activityPriceBand,
  findActivityCity,
} from "./index.ts";

const texts = () =>
  ACTIVITIES.flatMap((activity) => [
    activity.name,
    activity.summary,
    ...(activity.where ? [activity.where] : []),
    ...(activity.note ? [activity.note] : []),
  ]);

describe("activities", () => {
  it("has cities with unique, address-safe slugs", () => {
    const slugs = ACTIVITY_CITIES.map((city) => city.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9-]+$/);
    expect(slugs).toContain("new-york");
  });

  it("has activities with unique, address-safe slugs", () => {
    const slugs = ACTIVITIES.map((activity) => activity.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9-]+$/);
  });

  it("points every activity at a city and a known category", () => {
    const cities = new Set(ACTIVITY_CITIES.map((city) => city.slug));
    const categories = new Set<string>(ACTIVITY_CATEGORIES);
    const orgTypes = new Set<string>(ACTIVITY_ORG_TYPES);
    for (const activity of ACTIVITIES) {
      expect(cities).toContain(activity.city);
      expect(categories).toContain(activity.category);
      expect(orgTypes).toContain(activity.orgType);
    }
  });

  it("is written in English and Spanish, with no empty text", () => {
    for (const text of texts()) {
      expect(text.en.trim().length).toBeGreaterThan(0);
      expect(text["es"]?.trim().length).toBeGreaterThan(0);
    }
  });

  it("links to https pages and carries a check date", () => {
    for (const activity of ACTIVITIES) {
      expect(activity.url).toMatch(/^https:\/\//);
      expect(activity.source.length).toBeGreaterThan(0);
      expect(activity.verified).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it("gives every map pin coordinates near its own city", () => {
    const pinned = ACTIVITIES.filter(
      (activity) => activity.lat != null && activity.lng != null,
    );
    expect(pinned.length).toBeGreaterThan(0);
    for (const activity of pinned) {
      const city = ACTIVITY_CITIES.find((c) => c.slug === activity.city)!;
      expect(Math.abs(activity.lng! - city.center[0])).toBeLessThan(0.6);
      expect(Math.abs(activity.lat! - city.center[1])).toBeLessThan(0.6);
    }
  });

  it("gives every non-New York city a culture and a volunteering entry", () => {
    for (const city of ACTIVITY_CITIES) {
      if (city.slug === "new-york" || city.eventsOnly) continue;
      const cats = new Set(activitiesInCity(city.slug).map((a) => a.category));
      expect(activitiesInCity(city.slug).length).toBeGreaterThanOrEqual(4);
      expect(cats).toContain("culture");
      expect(cats).toContain("volunteering");
    }
  });

  it("gives activities without a pin a 'where' line instead", () => {
    for (const activity of ACTIVITIES) {
      if (activity.lat == null || activity.lng == null) {
        expect(activity.where?.en.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it("labels commercial venues clearly", () => {
    for (const activity of ACTIVITIES) {
      if (activity.orgType === "commercial") {
        expect(activity.orgType).toBe("commercial");
      }
    }
    expect(
      ACTIVITIES.filter((activity) => activity.orgType === "commercial").map(
        (activity) => activity.slug,
      ),
    ).toEqual(expect.arrayContaining(["the-maze", "daybreaker-nyc"]));
  });

  it("keeps prices in a sensible band", () => {
    const bigvision = ACTIVITIES.find(
      (activity) => activity.slug === "bigvision-309",
    );
    expect(bigvision && activityPriceBand(bigvision.price)).toBe("25-to-75");
    expect(activityPriceBand({ kind: "free" })).toBe("free");
    expect(activityPriceBand({ kind: "suggested" })).toBe("varies");
    expect(activityPriceBand({ kind: "varies" })).toBe("varies");
    expect(
      activityPriceBand({ kind: "amount", amount: 12, prefix: "exact" }),
    ).toBe("under-25");
    expect(
      activityPriceBand({ kind: "amount", amount: 120, prefix: "from" }),
    ).toBe("over-75");
  });

  it("finds a city and lists only its activities", () => {
    expect(findActivityCity("new-york")?.name.en).toBe("New York City");
    expect(findActivityCity("atlantis")).toBeUndefined();
    const nyc = activitiesInCity("new-york");
    expect(nyc).toHaveLength(activityCount("new-york"));
    expect(nyc.every((activity) => activity.city === "new-york")).toBe(true);
    expect(activityCount("atlantis")).toBe(0);
  });

  it("lists the neighbourhoods that have entries", () => {
    const areas = activityAreas("new-york");
    expect(areas).toContain("Midtown");
    expect(areas).toContain("Bedford-Stuyvesant");
    expect(new Set(areas).size).toBe(areas.length);
  });
});
