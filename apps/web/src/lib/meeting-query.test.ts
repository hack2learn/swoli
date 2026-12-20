import { describe, expect, it } from "vitest";
import {
  distanceUnit,
  formatDistance,
  formatTime,
  languageName,
  visitorLanguages,
  weekdayName,
} from "./format.ts";
import {
  finderParams,
  parseFinderQuery,
  roundCoordinate,
  toNameSearch,
  toSearch,
} from "./meeting-query.ts";

const parse = (qs: string) => parseFinderQuery(new URLSearchParams(qs));

describe("parseFinderQuery", () => {
  it("reads a normal search and rounds the location to about 1 km", () => {
    const q = parse(
      "lat=52.52437&lng=13.41053&r=50&day=1&day=3&when=evening&venue=in_person&fmt=open&fmt=women",
    );
    expect(q).toMatchObject({
      lat: 52.52,
      lng: 13.41,
      radiusKm: 50,
      days: [1, 3],
      when: "evening",
      venue: "in_person",
      formats: ["open", "women"],
    });
  });

  it("accepts the old meeting type names from saved links", () => {
    expect(
      parse("fmt=young_people&fmt=people_of_color&fmt=native_american&fmt=open")
        .formats,
    ).toEqual(["youth", "bipoc", "open"]);
    expect(parse("fmt=youth&fmt=bipoc").formats).toEqual(["youth", "bipoc"]);
  });

  it("ignores values that are out of range or unknown", () => {
    const q = parse(
      "lat=999&lng=5&r=7&day=9&day=x&day=-1&when=noon&venue=moon&fmt=free&fmt=open",
    );
    expect(q.lat).toBeNull();
    expect(q.lng).toBeNull();
    expect(q.radiusKm).toBe(25);
    expect(q.days).toEqual([]);
    expect(q.when).toBeNull();
    expect(q.venue).toBe("any");
    expect(q.formats).toEqual(["open"]);
  });

  it("needs both coordinates", () => {
    expect(parse("lat=10").lat).toBeNull();
    expect(parse("lng=10").lng).toBeNull();
    expect(parse("lat=&lng=").lat).toBeNull();
  });

  it("limits the length of the place text", () => {
    expect(parse(`q=${"x".repeat(500)}`).place).toHaveLength(100);
  });

  it("removes repeated days", () => {
    expect(parse("day=2&day=2&day=0").days).toEqual([0, 2]);
  });
});

describe("who the meetings are for", () => {
  it("defaults to people in recovery and accepts friends and family", () => {
    expect(parse("").audience).toBe("recovery");
    expect(parse("for=family").audience).toBe("family");
    expect(parse("for=anything").audience).toBe("recovery");
  });

  it("is passed to the search and kept in links", () => {
    expect(toSearch(parse("lat=1&lng=2&for=family"), null).audience).toBe(
      "family",
    );
    expect(finderParams({ audience: "family" }).toString()).toBe("for=family");
    expect(finderParams({ audience: "recovery" }).toString()).toBe("");
  });
});

describe("language choice", () => {
  it("reads any language, my languages, or one language", () => {
    expect(parse("").language).toBe("");
    expect(parse("lang=mine").language).toBe("mine");
    expect(parse("lang=ES").language).toBe("es");
    expect(parse("lang=<script>").language).toBe("");
    expect(parse("lang=klingon").language).toBe("");
  });

  it("puts the visitor's languages first when no language is chosen", () => {
    const s = toSearch(parse("lat=1&lng=2"), null, ["es", "en"]);
    expect(s.preferLanguages).toEqual(["es", "en"]);
    expect(s.languages).toBeUndefined();
  });

  it("limits to the visitor's languages, including meetings that list none", () => {
    const s = toSearch(parse("lat=1&lng=2&lang=mine"), null, ["es"]);
    expect(s.languages).toEqual(["es"]);
    expect(s.includeUnknownLanguage).toBe(true);
    expect(s.preferLanguages).toEqual(["es"]);
  });

  it("limits to one chosen language, excluding unknown ones", () => {
    const s = toSearch(parse("lat=1&lng=2&lang=de"), null, ["es"]);
    expect(s.languages).toEqual(["de"]);
    expect(s.includeUnknownLanguage).toBeUndefined();
  });

  it("is kept in links", () => {
    expect(finderParams({ language: "de" }).toString()).toBe("lang=de");
    expect(finderParams({ language: "" }).toString()).toBe("");
  });
});

describe("toSearch", () => {
  it("builds the database search", () => {
    const s = toSearch(
      parse(
        "lat=40.7&lng=-74&r=10&day=2&when=morning&venue=in_person&fmt=open",
      ),
      "narcotics",
    );
    expect(s).toMatchObject({
      lat: 40.7,
      lng: -74,
      radiusKm: 10,
      days: [2],
      fromTime: "05:00",
      toTime: "11:59",
      venues: ["in_person", "hybrid"],
      formats: ["open"],
      addiction: "narcotics",
    });
  });

  it("only searches online meetings when asked, without a place", () => {
    const s = toSearch(parse("venue=online"), null);
    expect(s.venues).toEqual(["online"]);
    expect(s.lat).toBeUndefined();
    expect(s.radiusKm).toBeUndefined();
  });
});

describe("name search", () => {
  it("reads the name-only mode from the URL", () => {
    expect(parse("q=Grateful%20Group&by=name").byName).toBe(true);
    expect(parse("q=Grateful%20Group").byName).toBe(false);
  });

  it("keeps the filters but drops the place limit", () => {
    const s = toNameSearch(
      parse("q=Grateful%20Group&lat=40.7&lng=-74&r=10&day=2&venue=in_person"),
      "alcohol",
    );
    expect(s).toMatchObject({
      name: "Grateful Group",
      days: [2],
      venues: ["in_person", "hybrid"],
      addiction: "alcohol",
    });
    expect(s.lat).toBeUndefined();
    expect(s.lng).toBeUndefined();
    expect(s.radiusKm).toBeUndefined();
  });

  it("never filters a place search by name", () => {
    expect(toSearch(parse("q=Berlin"), null).name).toBeUndefined();
  });
});

describe("finderParams", () => {
  it("round trips a query", () => {
    const q = parse(
      "q=Berlin&by=name&lat=52.52&lng=13.41&r=50&day=1&when=evening&venue=online&fmt=open",
    );
    expect(parseFinderQuery(finderParams(q))).toEqual(q);
  });

  it("leaves out default values", () => {
    expect(
      finderParams({ radiusKm: 25, venue: "any", days: [] }).toString(),
    ).toBe("");
  });

  it("rounds coordinates", () => {
    expect(roundCoordinate(52.52437)).toBe(52.52);
    expect(finderParams({ lat: 1.23456, lng: 9.87654 }).toString()).toBe(
      "lat=1.23&lng=9.88",
    );
  });
});

describe("formatting", () => {
  it("names weekdays in the visitor's language", () => {
    expect(weekdayName("en", 0)).toBe("Sunday");
    expect(weekdayName("es", 1)).toBe("lunes");
    expect(weekdayName("en", 6, "short")).toBe("Sat");
  });

  it("formats times for the language", () => {
    expect(formatTime("en", "18:30")).toMatch(/6:30\s?PM/);
    expect(formatTime("es", "18:30")).toMatch(/18:30|6:30/);
  });

  it("chooses miles or kilometres from the browser region", () => {
    expect(distanceUnit("en-US,en;q=0.9")).toBe("mi");
    expect(distanceUnit("en-GB")).toBe("mi");
    expect(distanceUnit("en-AU")).toBe("km");
    expect(distanceUnit("en")).toBe("mi");
    expect(distanceUnit("es-MX")).toBe("km");
    expect(distanceUnit(null)).toBe("km");
  });

  it("names languages in the visitor's language", () => {
    expect(languageName("en", "es")).toBe("Spanish");
    expect(languageName("es", "de")).toBe("alemán");
    expect(languageName("en", "zzz-not-a-language")).toBe("zzz-not-a-language");
  });

  it("finds the languages a visitor uses", () => {
    expect(
      [...visitorLanguages("es-MX,es;q=0.9,en;q=0.8", "es")].sort(),
    ).toEqual(["en", "es"]);
    expect([...visitorLanguages(null, "en")]).toEqual(["en"]);
    expect([...visitorLanguages("*,;q=1", "en")]).toEqual(["en"]);
  });

  it("formats distances", () => {
    expect(formatDistance("en", 10, "km")).toBe("10 km");
    expect(formatDistance("en", 1.6, "mi")).toBe("1 mi");
    expect(formatDistance("es", 2.5, "km")).toBe("2,5 km");
  });
});
