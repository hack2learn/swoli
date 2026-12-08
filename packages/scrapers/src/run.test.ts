import { beforeEach, describe, expect, it, vi } from "vitest";
import type { NormalizedMeeting } from "./normalize.ts";
import type { ReachoutMeeting } from "./reachout/types.ts";

const stored: NormalizedMeeting[][] = [];
const removed: string[] = [];
let pages: ReachoutMeeting[][] = [];

vi.mock("./store.ts", () => ({
  countBySource: async () => 1000,
  upsertMeetings: async (rows: NormalizedMeeting[]) => {
    stored.push(rows);
  },
  removeStale: async (source: string) => {
    removed.push(source);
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
  streamFellowshipMeetings: async function* () {
    for (const page of pages) yield page;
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
