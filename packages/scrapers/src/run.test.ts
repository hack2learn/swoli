import { beforeEach, describe, expect, it, vi } from "vitest";
import type { NormalizedMeeting } from "./normalize.ts";
import type { ReachoutMeeting } from "./reachout/types.ts";

const stored: NormalizedMeeting[][] = [];
const removed: string[] = [];
const removedSince: Date[] = [];
let pages: ReachoutMeeting[][] = [];

vi.mock("./store.ts", () => ({
  countBySource: async () => 1000,
  countSeenSince: async () => stored.flat().length,
  upsertMeetings: async (rows: NormalizedMeeting[]) => {
    stored.push(rows);
  },
  removeStale: async (source: string, runStart: Date) => {
    removed.push(source);
    removedSince.push(runStart);
    return 7;
  },
}));

vi.mock("./medlineplus/import.ts", () => ({
  importMedlinePlus: async () => ({
    source: "MedlinePlus",
    fetched: 52,
    stored: 52,
  }),
}));

vi.mock("./reachout/client.ts", () => ({
  startPosition: async () => ({ countries: ["US"], index: 0, cursor: null }),
  streamFellowshipMeetings: async function* (
    _code: string,
    _options: unknown,
    from: { cursor: string | null },
  ) {
    for (let i = Number(from.cursor ?? 0); i < pages.length; i++) {
      yield {
        meetings: pages[i],
        next:
          i + 1 < pages.length
            ? { countries: ["US"], index: 0, cursor: String(i + 1) }
            : null,
      };
    }
  },
}));

const { importAll } = await import("./run.ts");

const meeting = (i: number): ReachoutMeeting => ({
  slug: `reachout-${i}`,
  name: `Meeting ${i}`,
  day: 1,
  time: "19:00",
  timezone: "America/Chicago",
  types: [],
  attendance_option: "in_person",
  address: `${i} Main St`,
  city: "Chicago",
  state: "IL",
  country: "US",
  latitude: 41.88 + i / 10000,
  longitude: -87.63,
  approximate: "no",
  url: "https://example.org",
  fellowship: "AA",
});

beforeEach(() => {
  stored.length = 0;
  removed.length = 0;
  removedSince.length = 0;
  pages = [];
});

describe("importAll with caps", () => {
  it("keeps only the sample and removes everything else, even when that is far fewer than before", async () => {
    pages = [
      Array.from({ length: 200 }, (_, i) => meeting(i)),
      Array.from({ length: 200 }, (_, i) => meeting(200 + i)),
    ];
    const out = await importAll({
      sources: ["reachout"],
      fellowships: ["AA"],
      caps: { main: 50, other: 25 },
      deadline: Date.now() + 60_000,
    });
    expect(out.results).toEqual([
      { source: "Reachout: AA", fetched: 400, stored: 50, removed: 7 },
    ]);
    expect(stored.flat()).toHaveLength(50);
    expect(removed).toEqual(["reachout:aa"]);
  });

  it("does not remove anything when the fellowship returned nothing", async () => {
    const out = await importAll({
      sources: ["reachout"],
      fellowships: ["AA"],
      caps: { main: 50, other: 25 },
      deadline: Date.now() + 60_000,
    });
    expect(out.results[0]).toMatchObject({ fetched: 0, skippedRemoval: true });
    expect(removed).toEqual([]);
  });

  it("without caps, stores everything", async () => {
    pages = [Array.from({ length: 120 }, (_, i) => meeting(i))];
    const out = await importAll({
      sources: ["reachout"],
      fellowships: ["AA"],
      deadline: Date.now() + 60_000,
    });
    expect(out.results[0]).toMatchObject({ stored: 120 });
    expect(stored.flat()).toHaveLength(120);
  });

  it("reads MedlinePlus only when asked for by name", async () => {
    const named = await importAll({
      sources: ["medlineplus"],
      deadline: Date.now() + 60_000,
    });
    expect(named.results).toEqual([
      { source: "MedlinePlus", fetched: 52, stored: 52 },
    ]);
    const byDefault = await importAll({
      sources: ["reachout"],
      fellowships: [],
      deadline: Date.now() + 60_000,
    });
    expect(byDefault.results.some((r) => r.source === "MedlinePlus")).toBe(
      false,
    );
  });
});

describe("importAll without caps", () => {
  it("pauses after pauseAt and carries on from where it stopped", async () => {
    // 600 of the 1000 listings stored before, so the run is big enough to remove stale ones.
    pages = [0, 1, 2].map((p) =>
      Array.from({ length: 200 }, (_, i) => meeting(p * 200 + i)),
    );
    const first = await importAll({
      sources: ["reachout"],
      fellowships: ["AA"],
      deadline: Date.now() + 60_000,
      pauseAt: Date.now() - 1,
    });
    expect(first.results).toEqual([]);
    expect(stored.flat()).toHaveLength(200);
    expect(removed).toEqual([]);
    expect(first.next).toMatchObject({
      units: [{ kind: "reachout", code: "AA" }],
      reachout: {
        previous: 1000,
        fetched: 200,
        position: { countries: ["US"], index: 0, cursor: "1" },
      },
    });
    expect(first.next?.runStart).toEqual(expect.any(String));

    const second = await importAll({
      deadline: Date.now() + 60_000,
      resume: first.next,
    });
    expect(second.results).toEqual([
      { source: "Reachout: AA", fetched: 600, stored: 600, removed: 7 },
    ]);
    expect(second.next).toBeUndefined();
    expect(removed).toEqual(["reachout:aa"]);
    expect(removedSince[0]?.toISOString()).toBe(first.next?.runStart);
  });
});
