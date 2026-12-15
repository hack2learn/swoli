import { ACTIVITIES } from "@swoli/resources";
import { describe, expect, it } from "vitest";
import {
  activityFilterQuery,
  activityHref,
  categoryLabel,
  checkedLabel,
  filterActivities,
  hasActivityFilters,
  parseActivityFilters,
  priceLabel,
} from "./activities.ts";

const filters = (query: string) =>
  parseActivityFilters(new URLSearchParams(query));

describe("activity filters", () => {
  it("keeps only values the site knows", () => {
    expect(filters("category=nope").category).toBeNull();
    expect(filters("cost=varies").cost).toBeNull();
    expect(filters("borough=atlantis").borough).toBeNull();
    expect(filters("category=active&cost=free&borough=brooklyn")).toMatchObject(
      {
        category: "active",
        cost: "free",
        borough: "brooklyn",
      },
    );
  });

  it("trims the search and caps its length", () => {
    expect(filters("q=++yoga++").q).toBe("yoga");
    expect(filters(`q=${"a".repeat(200)}`).q).toHaveLength(80);
  });

  it("filters by category, cost and borough", () => {
    const active = filterActivities(
      ACTIVITIES,
      filters("category=active"),
      "en",
    );
    expect(active.length).toBeGreaterThan(0);
    expect(active.every((activity) => activity.category === "active")).toBe(
      true,
    );

    const free = filterActivities(ACTIVITIES, filters("cost=free"), "en");
    expect(free.every((activity) => activity.price.kind === "free")).toBe(true);

    const brooklyn = filterActivities(
      ACTIVITIES,
      filters("borough=brooklyn"),
      "en",
    );
    expect(brooklyn.length).toBeGreaterThan(0);
    expect(brooklyn.every((activity) => activity.borough === "brooklyn")).toBe(
      true,
    );
  });

  it("searches without accents or case", () => {
    const results = filterActivities(
      ACTIVITIES,
      filters("q=staten island"),
      "en",
    );
    expect(
      results.some((activity) => activity.slug === "next-step-recovery-center"),
    ).toBe(true);
    const spanish = filterActivities(ACTIVITIES, filters("q=ESCALADA"), "es");
    expect(
      spanish.some((activity) => activity.slug === "the-phoenix-nyc"),
    ).toBe(true);
  });

  it("knows when a filter is active and builds shareable links", () => {
    expect(hasActivityFilters(filters(""))).toBe(false);
    expect(hasActivityFilters(filters("q=yoga"))).toBe(true);

    const current = filters("category=active&q=yoga");
    expect(activityFilterQuery(current)).toBe("?q=yoga&category=active");
    expect(
      activityHref("/en/activities/new-york", current, { category: "social" }),
    ).toBe("/en/activities/new-york?q=yoga&category=social");
    expect(
      activityHref("/en/activities/new-york", current, { category: null }),
    ).toBe("/en/activities/new-york?q=yoga");
  });
});

describe("activity labels", () => {
  it("shows free, varying and monthly prices", () => {
    const labels = {
      free: "Free",
      suggested: "Pay what you wish",
      varies: "Price varies",
      about: (amount: string) => `≈ ${amount}`,
      from: (amount: string) => `From ${amount}`,
      perMonth: "/month",
    };
    expect(priceLabel({ kind: "free" }, labels)).toBe("Free");
    expect(priceLabel({ kind: "suggested" }, labels)).toBe("Pay what you wish");
    expect(priceLabel({ kind: "varies" }, labels)).toBe("Price varies");
    expect(
      priceLabel(
        { kind: "amount", amount: 49, prefix: "about", unit: "month" },
        labels,
      ),
    ).toBe("≈ $49/month");
    expect(
      priceLabel({ kind: "amount", amount: 20, prefix: "from" }, labels),
    ).toBe("From $20");
    expect(
      priceLabel({ kind: "amount", amount: 20, prefix: "exact" }, labels),
    ).toBe("$20");
  });

  it("translates category names and dates", () => {
    expect(
      categoryLabel("volunteering", {
        active: "Active",
        social: "Social",
        culture: "Culture",
        outdoors: "Outdoors",
        volunteering: "Volunteering",
        mindfulness: "Mindfulness",
        food: "Food tours",
        creativity: "Creative",
        fun: "Fun",
      }),
    ).toBe("Volunteering");
    expect(checkedLabel("2026-12-10", "en")).toBe("10 December 2026");
    expect(checkedLabel("2026-12-10", "es")).toBe("10 de diciembre de 2026");
  });
});
