import { ADDICTIONS } from "@swoli/db";
import { describe, expect, it } from "vitest";
import {
  PASSAGES,
  PASSAGE_SOURCE,
  RESOURCES,
  countriesWithData,
  dailyReadings,
  emergencyFor,
  findResources,
  helplinesFor,
  localized,
  passageForDay,
} from "./index.ts";

// The languages the site offers. Every entry must be written in each of them.
const SITE_LANGUAGES = ["en", "es"];

describe("every resource", () => {
  it("has a unique id", () => {
    const ids = RESOURCES.map((r) => r.id);
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
  });

  it("links to a secure page with no tracking", () => {
    for (const r of RESOURCES) {
      expect(r.url, r.id).toMatch(/^https:\/\//);
      expect(r.url, r.id).not.toMatch(/[?&](utm_|fbclid|gclid)/i);
      for (const c of r.contacts ?? []) {
        if (c.kind === "chat") expect(c.href, r.id).toMatch(/^https:\/\//);
      }
    }
  });

  it("is written in every language the site offers", () => {
    for (const r of RESOURCES) {
      for (const lang of SITE_LANGUAGES) {
        expect(r.summary[lang]?.trim(), `${r.id} summary ${lang}`).toBeTruthy();
        if (r.note)
          expect(r.note[lang]?.trim(), `${r.id} note ${lang}`).toBeTruthy();
      }
    }
  });

  it("names a country, a language and a topic that exist", () => {
    const slugs = ADDICTIONS.map((a) => a.slug as string);
    for (const r of RESOURCES) {
      expect(r.countries.length, r.id).toBeGreaterThan(0);
      for (const c of r.countries) expect(c, r.id).toMatch(/^([A-Z]{2}|\*)$/);
      expect(r.languages.length, r.id).toBeGreaterThan(0);
      for (const l of r.languages) expect(l, r.id).toMatch(/^[a-z]{2}$/);
      if (r.topics !== "all") {
        expect(r.topics.length, r.id).toBeGreaterThan(0);
        for (const t of r.topics) expect(slugs, r.id).toContain(t);
      }
    }
  });

  it("was verified on a real day that is not in the future", () => {
    for (const r of RESOURCES) {
      expect(r.verified, r.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      const time = Date.parse(r.verified);
      expect(Number.isNaN(time), r.id).toBe(false);
      expect(time, r.id).toBeLessThanOrEqual(Date.now());
    }
  });
});

describe("contact details", () => {
  const contacts = RESOURCES.flatMap((r) =>
    (r.contacts ?? []).map((c) => ({ id: r.id, ...c })),
  );

  it("uses dialable phone and text links", () => {
    for (const c of contacts) {
      if (c.kind === "call") expect(c.href, c.id).toMatch(/^tel:[+0-9]+$/);
      if (c.kind === "text") expect(c.href, c.id).toMatch(/^sms:[+0-9]+$/);
      for (const lang of SITE_LANGUAGES) {
        expect(c.label[lang]?.trim(), `${c.id} contact ${lang}`).toBeTruthy();
      }
    }
  });

  it("gives every helpline a way to reach it", () => {
    for (const r of RESOURCES.filter(
      (x) => x.type === "helpline" && !x.countries.includes("*"),
    )) {
      expect(r.contacts?.length ?? 0, r.id).toBeGreaterThan(0);
    }
  });

  it("gives every crisis line a phone or text contact, never only a website", () => {
    for (const r of RESOURCES.filter(
      (x) => x.crisis && !x.countries.includes("*"),
    )) {
      expect(
        r.contacts?.some((c) => c.kind === "call" || c.kind === "text"),
        r.id,
      ).toBe(true);
    }
  });
});

describe("emergency numbers", () => {
  it("exist for every country that has a helpline", () => {
    const countries = new Set(
      RESOURCES.filter((r) => r.type === "helpline").flatMap(
        (r) => r.countries,
      ),
    );
    countries.delete("*");
    for (const c of countries) expect(emergencyFor(c), c).toBeDefined();
  });

  it("are dialable", () => {
    for (const code of countriesWithData()) {
      for (const n of emergencyFor(code)?.numbers ?? []) {
        expect(n.tel).toMatch(/^[0-9]{3}$/);
        expect(n.label.en).toBeTruthy();
        expect(n.label.es).toBeTruthy();
      }
    }
  });

  it("returns nothing for an unknown country", () => {
    expect(emergencyFor("ZZ")).toBeUndefined();
    expect(emergencyFor(null)).toBeUndefined();
  });
});

describe("finding resources", () => {
  it("puts local entries before worldwide ones", () => {
    const list = findResources({ country: "MX", type: "helpline" });
    const firstWorldwide = list.findIndex((r) => r.countries.includes("*"));
    const lastLocal = list
      .map((r) => r.countries.includes("MX"))
      .lastIndexOf(true);
    expect(lastLocal).toBeLessThan(firstWorldwide);
  });

  it("keeps entries for other countries out", () => {
    const ids = findResources({ country: "MX", type: "helpline" }).map(
      (r) => r.id,
    );
    expect(ids).toContain("mx-linea-de-la-vida");
    expect(ids).not.toContain("us-988");
  });

  it("filters by topic, treating entries for all topics as matching", () => {
    const gambling = findResources({ topic: "gambling" });
    expect(gambling.some((r) => r.id === "us-problem-gambling")).toBe(true);
    expect(gambling.some((r) => r.id === "program-aa")).toBe(false);
    expect(gambling.some((r) => r.id === "program-smart")).toBe(true);
  });

  it("never returns an entry for another topic", () => {
    for (const { slug } of ADDICTIONS) {
      for (const r of findResources({ topic: slug })) {
        expect(
          r.topics === "all" || r.topics.includes(slug),
          `${r.id} was returned for ${slug}`,
        ).toBe(true);
      }
    }
  });

  it("keeps fellowship daily readings to their own topic", () => {
    const alcohol = findResources({ type: "daily", topic: "alcohol" }).map(
      (r) => r.id,
    );
    expect(alcohol).toContain("daily-aa-reflections");
    expect(alcohol).not.toContain("daily-na-jft");
    expect(alcohol).not.toContain("daily-na-spad");
    const narcotics = findResources({ type: "daily", topic: "narcotics" }).map(
      (r) => r.id,
    );
    expect(narcotics).toContain("daily-na-jft");
    expect(narcotics).not.toContain("daily-aa-reflections");
    // A topic with no reading of its own gets only the general one.
    expect(
      findResources({ type: "daily", topic: "gambling" }).map((r) => r.id),
    ).toEqual(["daily-emmet-fox"]);
  });

  it("filters by language and by audience", () => {
    expect(
      findResources({ language: "es" }).every((r) =>
        r.languages.includes("es"),
      ),
    ).toBe(true);
    const family = findResources({ audience: "family" });
    expect(family.some((r) => r.id === "program-al-anon")).toBe(true);
    expect(family.some((r) => r.id === "program-aa")).toBe(false);
  });

  it("picks the right text for a language and falls back to English", () => {
    const text = { en: "Hello", es: "Hola" };
    expect(localized(text, "es")).toBe("Hola");
    expect(localized(text, "de")).toBe("Hello");
  });
});

describe("Help now", () => {
  it("lists crisis lines before addiction helplines for a country", () => {
    const us = helplinesFor("US");
    expect(us.crisis[0]?.id).toBe("us-988");
    expect(us.addiction.map((r) => r.id)).toContain("us-samhsa-helpline");
    expect(us.crisis.every((r) => r.crisis)).toBe(true);
    expect(us.addiction.every((r) => !r.crisis)).toBe(true);
  });

  it("always offers the worldwide directories", () => {
    expect(helplinesFor(null).elsewhere.map((r) => r.id)).toContain(
      "world-find-a-helpline",
    );
    expect(helplinesFor("ZZ").crisis).toEqual([]);
  });

  it("has daily readings for the strip", () => {
    const daily = dailyReadings();
    expect(daily.length).toBeGreaterThanOrEqual(2);
    expect(daily.every((r) => r.type === "daily")).toBe(true);
  });
});

describe("daily passages", () => {
  it("has a unique id and both languages for each passage", () => {
    const ids = PASSAGES.map((p) => p.id);
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
    for (const p of PASSAGES) {
      for (const lang of SITE_LANGUAGES) {
        expect(p.text[lang]?.trim(), `${p.id} text ${lang}`).toBeTruthy();
        expect(p.section[lang]?.trim(), `${p.id} section ${lang}`).toBeTruthy();
      }
    }
  });

  it("keeps each passage short, because it is an excerpt, not the book", () => {
    for (const p of PASSAGES) {
      for (const lang of SITE_LANGUAGES) {
        expect(p.text[lang]!.length, `${p.id} ${lang}`).toBeLessThanOrEqual(
          450,
        );
      }
    }
    expect(PASSAGES.length).toBeGreaterThanOrEqual(30);
  });

  it("credits the book and links to its licence in each language", () => {
    for (const lang of SITE_LANGUAGES) {
      expect((PASSAGE_SOURCE.credit as Record<string, string>)[lang]).toContain(
        "Recovery Dharma",
      );
      expect(
        (PASSAGE_SOURCE.licenceUrl as Record<string, string>)[lang],
      ).toMatch(/^https:\/\/creativecommons\.org\//);
    }
    expect(PASSAGE_SOURCE.bookUrl).toMatch(/^https:\/\//);
  });

  it("shows the same passage all day and moves to the next at midnight UTC", () => {
    const morning = passageForDay(new Date("2026-12-08T00:00:01Z"));
    const night = passageForDay(new Date("2026-12-08T23:59:59Z"));
    const next = passageForDay(new Date("2026-12-09T00:00:01Z"));
    expect(morning.id).toBe(night.id);
    expect(next.id).not.toBe(morning.id);
  });

  it("goes through every passage before repeating one", () => {
    const seen = new Set<string>();
    for (let d = 0; d < PASSAGES.length; d++) {
      seen.add(passageForDay(new Date(Date.UTC(2026, 0, 1 + d))).id);
    }
    expect(seen.size).toBe(PASSAGES.length);
  });
});
