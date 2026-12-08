import { describe, expect, it } from "vitest";
import type { NormalizedMeeting } from "./normalize.ts";
import {
  Sampler,
  SampleSet,
  TEST_CITIES,
  capFor,
  distanceKm,
  parseCaps,
  stableHash,
} from "./sample.ts";

const base: NormalizedMeeting = {
  source: "s",
  sourceId: "0",
  fellowship: "aa",
  name: "Meeting",
  weekday: 1,
  startTime: "19:00",
  durationMinutes: 60,
  timezone: null,
  venue: "in_person",
  locationName: null,
  address: null,
  city: null,
  region: null,
  postalCode: null,
  country: null,
  latitude: 0,
  longitude: 0,
  onlineUrl: null,
  onlinePhone: null,
  formats: [],
  sourceFormats: [],
  languages: [],
  notes: null,
  sourceUrl: "https://example.org",
  sourceName: null,
  approximate: false,
};

const meeting = (
  id: string,
  over: Partial<NormalizedMeeting> = {},
): NormalizedMeeting => ({
  ...base,
  sourceId: id,
  ...over,
});

const near = (cityIndex: number, id: string, offset = 0) =>
  meeting(id, {
    latitude: TEST_CITIES[cityIndex]!.lat + offset,
    longitude: TEST_CITIES[cityIndex]!.lng,
  });

describe("parseCaps", () => {
  it("needs both numbers to be positive whole numbers", () => {
    expect(parseCaps("50", "25")).toEqual({ main: 50, other: 25 });
    expect(parseCaps(undefined, "25")).toBeUndefined();
    expect(parseCaps("", "")).toBeUndefined();
    expect(parseCaps("0", "25")).toBeUndefined();
    expect(parseCaps("abc", "25")).toBeUndefined();
    expect(parseCaps("5.5", "25")).toBeUndefined();
  });
});

describe("capFor", () => {
  const caps = { main: 50, other: 25 };

  it("gives alcohol and narcotics fellowships the larger cap", () => {
    expect(capFor("aa", caps)).toBe(50);
    expect(capFor("al-anon", caps)).toBe(50);
    expect(capFor("na", caps)).toBe(50);
    expect(capFor("ca", caps)).toBe(50);
  });

  it("gives the others the smaller cap", () => {
    expect(capFor("oa", caps)).toBe(25);
    expect(capFor("ma", caps)).toBe(25);
    expect(capFor("ga", caps)).toBe(25);
  });

  it("gives unknown fellowships the smaller cap", () => {
    expect(capFor("nope", caps)).toBe(25);
  });
});

describe("helpers", () => {
  it("measures distance", () => {
    expect(distanceKm(0, 0, 0, 0)).toBe(0);
    const km = distanceKm(52.52, 13.405, 51.5074, -0.1278);
    expect(km).toBeGreaterThan(900);
    expect(km).toBeLessThan(950);
  });

  it("hashes the same text to the same number", () => {
    expect(stableHash("a")).toBe(stableHash("a"));
    expect(stableHash("a")).not.toBe(stableHash("b"));
  });
});

describe("Sampler", () => {
  it("never keeps more than its cap", () => {
    const s = new Sampler(10);
    for (let i = 0; i < 500; i++) s.add(near(i % 8, `p${i}`, i / 10000));
    for (let i = 0; i < 100; i++)
      s.add(
        meeting(`o${i}`, { venue: "online", latitude: null, longitude: null }),
      );
    expect(s.selected()).toHaveLength(10);
  });

  it("keeps the meetings nearest to a city", () => {
    const s = new Sampler(4);
    s.add(near(0, "far", 0.5));
    s.add(near(0, "close", 0.001));
    s.add(near(0, "mid", 0.1));
    const ids = s.selected().map((m) => m.sourceId);
    expect(ids).toEqual(["close", "mid", "far"]);
  });

  it("spreads over the cities", () => {
    const s = new Sampler(8);
    for (let c = 0; c < 8; c++)
      for (let i = 0; i < 20; i++) s.add(near(c, `c${c}-${i}`, i / 1000));
    const picked = s.selected();
    expect(picked).toHaveLength(8);
    expect(new Set(picked.map((m) => m.sourceId.split("-")[0])).size).toBe(8);
  });

  it("keeps about a fifth online", () => {
    const s = new Sampler(25);
    for (let i = 0; i < 200; i++) s.add(near(i % 8, `p${i}`, i / 10000));
    for (let i = 0; i < 200; i++)
      s.add(
        meeting(`o${i}`, { venue: "online", latitude: null, longitude: null }),
      );
    const picked = s.selected();
    expect(picked).toHaveLength(25);
    expect(picked.filter((m) => m.venue === "online")).toHaveLength(5);
  });

  it("fills with online meetings when there are few in person", () => {
    const s = new Sampler(10);
    s.add(near(1, "p1"));
    for (let i = 0; i < 30; i++)
      s.add(
        meeting(`o${i}`, { venue: "online", latitude: null, longitude: null }),
      );
    const picked = s.selected();
    expect(picked).toHaveLength(10);
    expect(picked.filter((m) => m.venue === "online")).toHaveLength(9);
  });

  it("fills with in-person meetings when there are no online ones", () => {
    const s = new Sampler(10);
    for (let i = 0; i < 30; i++) s.add(near(2, `p${i}`, i / 1000));
    expect(s.selected()).toHaveLength(10);
  });

  it("returns everything when there are fewer than the cap", () => {
    const s = new Sampler(50);
    s.add(near(0, "a"));
    s.add(meeting("b", { venue: "online", latitude: null, longitude: null }));
    expect(s.selected()).toHaveLength(2);
  });

  it("skips in-person meetings with no place", () => {
    const s = new Sampler(10);
    s.add(meeting("nowhere", { latitude: null, longitude: null }));
    expect(s.selected()).toHaveLength(0);
  });

  it("counts a hybrid meeting as in person", () => {
    const s = new Sampler(10);
    s.add({ ...near(0, "h"), venue: "hybrid" });
    expect(s.selected().map((m) => m.sourceId)).toEqual(["h"]);
  });

  it("picks the same meetings whatever order they arrive in", () => {
    const rows = Array.from({ length: 300 }, (_, i) =>
      near(i % 8, `p${i}`, (i % 37) / 1000),
    );
    const online = Array.from({ length: 50 }, (_, i) =>
      meeting(`o${i}`, { venue: "online", latitude: null, longitude: null }),
    );
    const pick = (all: NormalizedMeeting[]) => {
      const s = new Sampler(20);
      all.forEach((r) => s.add(r));
      return s
        .selected()
        .map((m) => m.sourceId)
        .sort();
    };
    const all = [...rows, ...online];
    expect(pick(all)).toEqual(pick([...all].reverse()));
  });
});

describe("SampleSet", () => {
  it("caps each fellowship on its own", () => {
    const set = new SampleSet({ main: 6, other: 3 });
    for (let i = 0; i < 40; i++) {
      set.add(near(1, `aa${i}`, i / 1000));
      set.add({ ...near(1, `oa${i}`, i / 1000), fellowship: "oa" });
    }
    const picked = set.selected();
    expect(picked.filter((m) => m.fellowship === "aa")).toHaveLength(6);
    expect(picked.filter((m) => m.fellowship === "oa")).toHaveLength(3);
  });
});
