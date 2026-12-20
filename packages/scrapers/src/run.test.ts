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

let koreaAaRows: NormalizedMeeting[] = [];
let koreaNa = { fetched: 0, rows: [] as NormalizedMeeting[] };

vi.mock("./korea-aa/import.ts", () => ({
  loadKoreaAaMeetings: () => koreaAaRows,
}));

vi.mock("./korea-na/import.ts", () => ({
  loadKoreaNaMeetings: async () => koreaNa,
}));

vi.mock("./client.ts", () => ({
  fetchServerList: async () => [],
  fetchServerFormats: async () => [],
  fetchServerMeetings: async () => [],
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

const listing = (
  source: "korea-aa" | "korea-na",
  id: string,
): NormalizedMeeting => ({
  source,
  sourceId: id,
  fellowship: source === "korea-aa" ? "aa" : "na",
  name: id,
  weekday: 1,
  startTime: "19:00:00",
  durationMinutes: null,
  timezone: "Asia/Seoul",
  venue: "in_person",
  locationName: null,
  address: null,
  city: "Seoul",
  region: null,
  postalCode: null,
  country: "South Korea",
  latitude: 37.5665,
  longitude: 126.978,
  onlineUrl: null,
  onlinePhone: null,
  formats: [],
  sourceFormats: [],
  languages: ["ko"],
  notes: null,
  sourceUrl: "https://example.org",
  sourceName: "Test",
  approximate: false,
});

beforeEach(() => {
  stored.length = 0;
  removed.length = 0;
  removedSince.length = 0;
  pages = [];
  koreaAaRows = [];
  koreaNa = { fetched: 0, rows: [] };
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

  it("caps and prunes Korea AA and Korea NA listings", async () => {
    koreaAaRows = Array.from({ length: 80 }, (_, i) =>
      listing("korea-aa", `aa-${i}`),
    );
    koreaNa = {
      fetched: 24,
      rows: Array.from({ length: 22 }, (_, i) =>
        listing("korea-na", `na-${i}`),
      ),
    };
    const out = await importAll({
      sources: ["korea-aa", "korea-na"],
      caps: { main: 50, other: 25 },
      deadline: Date.now() + 60_000,
    });
    expect(out.results).toEqual([
      { source: "A.A. Korea", fetched: 80, stored: 50, removed: 7 },
      {
        source: "Narcotics Anonymous Korea",
        fetched: 24,
        stored: 22,
        removed: 7,
      },
    ]);
    expect(stored.flat().filter((r) => r.source === "korea-aa")).toHaveLength(
      50,
    );
    expect(stored.flat().filter((r) => r.source === "korea-na")).toHaveLength(
      22,
    );
    expect(removed).toEqual(["korea-aa", "korea-na"]);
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
  it("imports Korea AA and Korea NA by default", async () => {
    koreaAaRows = [listing("korea-aa", "aa-1")];
    koreaNa = { fetched: 2, rows: [listing("korea-na", "na-1")] };
    const out = await importAll({ deadline: Date.now() + 60_000 });
    expect(out.results.map((r) => r.source)).toEqual(
      expect.arrayContaining(["A.A. Korea", "Narcotics Anonymous Korea"]),
    );
    expect(out.results).toContainEqual({
      source: "A.A. Korea",
      fetched: 1,
      stored: 1,
      skippedRemoval: true,
    });
    expect(out.results).toContainEqual({
      source: "Narcotics Anonymous Korea",
      fetched: 2,
      stored: 1,
      skippedRemoval: true,
    });
  });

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
