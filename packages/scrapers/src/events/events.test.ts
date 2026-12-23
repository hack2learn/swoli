import { afterEach, describe, expect, it, vi } from "vitest";
import { removeStaleEvents, upsertEvents } from "../store.ts";
import { importEvents } from "./import.ts";
import { classify, normalizeEvent } from "./normalize.ts";
import { EVENT_SOURCES } from "./sources.ts";
import { fetchTribeEvents, type TribeEvent } from "./tribe.ts";

vi.mock("../store.ts", () => ({
  upsertEvents: vi.fn(),
  removeStaleEvents: vi.fn(),
  storedEventPoints: vi.fn(async () => []),
}));

const source = EVENT_SOURCES[0]!;
const raw: TribeEvent = {
  id: 7,
  title: "Traditions Workshop ** Hybrid **",
  url: "https://nassauintergroup.org/event/traditions",
  utc_start_date: "2026-10-10 14:00:00",
  utc_end_date: "2026-10-10 16:00:00",
  timezone: "America/New_York",
};
const office = {
  venue: "Nassau Intergroup Office",
  address: "361 Hempstead Tpk",
  city: "West Hempstead",
  zip: "11552",
};
const respond = (body: unknown) =>
  vi.fn<typeof fetch>(async () => new Response(JSON.stringify(body)));

afterEach(() => vi.unstubAllGlobals());

describe("events import", () => {
  it.each([
    ["2026 Christmas Alkathon", "marathon"],
    ["New Year’s Eve Celebration", "party"],
    ["59th SENY Convention", "convention"],
    ["Traditions Workshop ** Hybrid **", "workshop"],
    ["SIA Treatment Facilities Committee Meeting", null],
    ["Monthly Intergroup Reps ** Hybrid **", null],
    ["Share-A-Day Planning Committee", null],
  ])("classifies %s as %s", (title, kind) => {
    expect(classify(title)).toBe(kind);
  });

  it("reads a venue list with a physical and a virtual entry", () => {
    expect(
      normalizeEvent({ ...raw, venue: [office, { venue: "On Zoom" }] }, source),
    ).toMatchObject({
      title: "Traditions Workshop",
      address: "361 Hempstead Tpk, West Hempstead, NY 11552",
      startsAt: new Date("2026-10-10T14:00:00Z"),
      online: true,
      latitude: null,
    });
  });

  it("accepts an empty venue list", () => {
    expect(
      normalizeEvent({ ...raw, title: "Picnic", venue: [] }, source),
    ).toMatchObject({ address: null, locationName: null, online: false });
  });

  it("refuses a next page on another host", async () => {
    const fetchImpl = respond({
      events: [raw],
      next_rest_url: "https://elsewhere.example/events?page=2",
    });
    await expect(
      fetchTribeEvents(source, new Date(), fetchImpl),
    ).rejects.toThrow("another host");
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("changes nothing when the feed is empty", async () => {
    vi.stubGlobal("fetch", respond({ events: [] }));
    expect(await importEvents(source)).toMatchObject({
      fetched: 0,
      skippedRemoval: true,
    });
    expect(upsertEvents).not.toHaveBeenCalled();
    expect(removeStaleEvents).not.toHaveBeenCalled();
  });
});
