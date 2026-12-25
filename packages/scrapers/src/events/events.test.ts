import { afterEach, describe, expect, it, vi } from "vitest";
import { removeStaleEvents, upsertEvents } from "../store.ts";
import { fetchAaemassEvents } from "./aaemass.ts";
import { importEvents } from "./import.ts";
import { classify, normalizeEvent } from "./normalize.ts";
import { EVENT_SOURCES } from "./sources.ts";
import { fetchMayoEvents } from "./mayo.ts";
import { fetchTribeEvents, type TribeEvent } from "./tribe.ts";

vi.mock("../store.ts", () => ({
  upsertEvents: vi.fn(),
  removeStaleEvents: vi.fn(),
  storedEventPoints: vi.fn(async () => []),
}));

const source = EVENT_SOURCES[0]!;
const newYorkNa = EVENT_SOURCES.find((s) => s.key === "newyorkna")!;
const chicago = EVENT_SOURCES.find((s) => s.key === "chicagona")!;
const sf = EVENT_SOURCES.find((s) => s.key === "aasfmarin")!;
const aaemass = EVENT_SOURCES.find((s) => s.key === "aaemass")!;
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

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("events import", () => {
  it.each([
    ["2026 Christmas Alkathon", "marathon"],
    ["Narathon", "marathon"],
    ["Na-Rathon", "marathon"],
    ["Alcothon", "marathon"],
    ["2026 Holiday Share-a-thon", "marathon"],
    ["Jay Celebrates 5 Years Clean", "social"],
    ["Trinece B. is celebrating 37 years", "social"],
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

  it("keeps online events and drops in-person events outside the source city", () => {
    const event: TribeEvent = {
      ...raw,
      title: "Christmas Day SF Alcathon",
    };
    expect(
      normalizeEvent(
        {
          ...event,
          venue: {
            address: "1751 Sacramento St",
            city: "San Francisco",
            state: "CA",
            zip: "94109",
          },
        },
        sf,
      ),
    ).toMatchObject({ city: "san-francisco" });
    expect(
      normalizeEvent(
        {
          ...event,
          venue: {
            address: "801 Grant Ave",
            city: "Novato",
            state: "CA",
            zip: "94945",
          },
        },
        sf,
      ),
    ).toBeNull();
    expect(normalizeEvent({ ...event, venue: [] }, sf)).not.toBeNull();
    expect(
      normalizeEvent(
        {
          ...event,
          venue: [
            {
              address: "801 Grant Ave",
              city: "Novato",
              state: "CA",
              zip: "94945",
            },
            { venue: "On Zoom" },
          ],
        },
        sf,
      ),
    ).toMatchObject({ online: true });
  });

  it("falls back to UTC when the feed sends an invalid timezone", () => {
    expect(normalizeEvent({ ...raw, timezone: "UTC+0" }, source)).toMatchObject(
      { timezone: "UTC" },
    );
  });

  it("reads an address from the description when there is no venue", () => {
    expect(
      normalizeEvent(
        {
          ...raw,
          title: "Queens Christmas Marathon",
          description:
            "<div>The I Can Club, 110-54 Farmers Blvd, St. Albans, NY 11412.</div>",
          venue: [],
        },
        source,
      ),
    ).toMatchObject({
      address: "110-54 Farmers Blvd, St. Albans, NY 11412",
      locationName: null,
    });
  });

  it("drops titles excluded by the source", () => {
    expect(
      normalizeEvent(
        { ...raw, title: "NJ 7th Annual “9 Day Marathon”" },
        newYorkNa,
      ),
    ).toBeNull();
  });

  it("drops events whose description address is in another state", () => {
    expect(
      normalizeEvent(
        {
          ...raw,
          title: "21st New England Regional Convention",
          description:
            "<strong>DoubleTree by Hilton Hotel, 50 Ferncroft Road, Danvers, MA 01923</strong>.",
          venue: [],
        },
        newYorkNa,
      ),
    ).toBeNull();
  });

  it("drops events whose venue is in another state", () => {
    expect(
      normalizeEvent(
        {
          ...raw,
          title: "Boston Christmas Marathon",
          venue: [
            {
              venue: "Boston Hotel",
              address: "1 Beacon St",
              city: "Boston",
              state: "MA",
              zip: "02108",
            },
          ],
        },
        newYorkNa,
      ),
    ).toBeNull();
  });

  it("keeps events whose venue is in the source's state", () => {
    expect(
      normalizeEvent(
        { ...raw, title: "Brooklyn Christmas Marathon", venue: [office] },
        newYorkNa,
      ),
    ).toMatchObject({
      city: "new-york",
      address: expect.stringContaining("NY"),
    });
  });

  it("maps Chicagoland NA events and converts their time zone", async () => {
    const fetchImpl = vi.fn<typeof fetch>(
      async () =>
        new Response(
          JSON.stringify([
            {
              id: 1,
              link: "https://chicagona.org/mayo/holiday-marathon-meetings/",
              title: { rendered: "Holiday Marathon Meetings" },
              meta: {
                event_start_date: "2026-12-24",
                event_start_time: "19:00",
                event_end_date: "2026-12-25",
                event_end_time: "19:00",
                timezone: "America/Chicago",
                location_name: "Calvary Episcopal Church",
                location_address: "105 W Maple St. Lombard, IL 60148",
              },
            },
            {
              id: 2,
              link: "https://chicagona.org/mayo/summer-marathon/",
              title: { rendered: "Summer Marathon" },
              meta: {
                event_start_date: "2027-06-01",
                event_start_time: "19:00",
                event_end_date: "2027-06-01",
                event_end_time: "21:00",
                timezone: "America/Chicago",
              },
            },
            {
              id: 3,
              link: "https://chicagona.org/mayo/too-far/",
              title: { rendered: "Too Far Marathon" },
              meta: {
                event_start_date: "2027-08-01",
                event_start_time: "12:00",
                event_end_date: "2027-08-01",
                event_end_time: "14:00",
                timezone: "America/Chicago",
              },
            },
          ]),
        ),
    );
    const events = await fetchMayoEvents(
      chicago,
      new Date("2026-12-24T12:00:00Z"),
      fetchImpl,
    );
    expect(events.map((e) => [e.id, e.utc_start_date])).toEqual([
      [1, "2026-12-25 01:00:00"],
      [2, "2027-06-02 00:00:00"],
    ]);
    expect(normalizeEvent(events[0]!, chicago)).toMatchObject({
      kind: "marathon",
      city: "chicago",
      addiction: "narcotics",
      address: "105 W Maple St. Lombard, IL 60148",
      locationName: "Calvary Episcopal Church",
    });
  });

  it("imports a Chicagoland NA feed through the mayo fetcher", async () => {
    const day = new Date(Date.now() + 30 * 86_400_000)
      .toISOString()
      .slice(0, 10);
    const next = new Date(Date.now() + 31 * 86_400_000)
      .toISOString()
      .slice(0, 10);
    vi.stubGlobal(
      "fetch",
      respond([
        {
          id: 4,
          link: "https://chicagona.org/mayo/wdroa-holiday-marathon-meetings/",
          title: { rendered: "WDROA Holiday Marathon Meetings" },
          meta: {
            event_start_date: day,
            event_start_time: "18:00",
            event_end_date: next,
            event_end_time: "18:00",
            timezone: "America/Chicago",
          },
        },
      ]),
    );
    expect(await importEvents(chicago)).toMatchObject({
      source: chicago.organization,
      fetched: 1,
      stored: 1,
    });
    expect(upsertEvents).toHaveBeenCalledWith([
      expect.objectContaining({ source: "chicagona", kind: "marathon" }),
    ]);
  });

  it("maps Area 30 AA events and filters to the next six months", async () => {
    const fetchImpl = vi.fn<typeof fetch>(
      async () =>
        new Response(
          JSON.stringify([
            {
              id: "abc-20261224",
              title: "Holiday Alkathon",
              start: "2026-12-24T15:00:00Z",
              end: "2026-12-25T20:00:00Z",
              allDay: false,
              location: "Lowell Center, 50 E Merrimack St, Lowell, MA 01852",
              description: "District 21",
            },
            {
              id: "old-1",
              title: "Old Marathon",
              start: "2026-12-01T15:00:00Z",
              end: "2026-12-01T20:00:00Z",
            },
            {
              id: "far-1",
              title: "Summer Marathon",
              start: "2027-08-01T15:00:00Z",
              end: "2027-08-01T20:00:00Z",
            },
          ]),
        ),
    );
    const events = await fetchAaemassEvents(
      aaemass,
      new Date("2026-12-24T12:00:00Z"),
      fetchImpl,
    );
    expect(events.map((e) => [e.id, e.utc_start_date, e.url])).toEqual([
      ["abc-20261224", "2026-12-24 15:00:00", "https://aaemass.org/events/"],
    ]);
    expect(normalizeEvent(events[0]!, aaemass)).toMatchObject({
      source: "aaemass",
      sourceId: "abc-20261224",
      kind: "marathon",
      city: "boston",
      addiction: "alcohol",
      startsAt: new Date("2026-12-24T15:00:00Z"),
      timezone: "America/New_York",
      address: "Lowell Center, 50 E Merrimack St, Lowell, MA 01852",
      locationName: null,
      sourceUrl: "https://aaemass.org/events/",
    });
  });

  it("imports the Area 30 AA feed", async () => {
    const start = new Date(Date.now() + 86_400_000);
    const end = new Date(start.getTime() + 3_600_000);
    vi.stubGlobal(
      "fetch",
      respond([
        {
          id: "abc-import",
          title: "Holiday Alkathon",
          start: start.toISOString(),
          end: end.toISOString(),
        },
      ]),
    );
    expect(await importEvents(aaemass)).toMatchObject({
      source: aaemass.organization,
      fetched: 1,
      stored: 1,
    });
    expect(upsertEvents).toHaveBeenCalledWith([
      expect.objectContaining({
        source: "aaemass",
        kind: "marathon",
        city: "boston",
      }),
    ]);
  });

  it("asks for recently started events so ongoing marathons are included", async () => {
    const fetchImpl = respond({ events: [] });
    await fetchTribeEvents(source, new Date("2026-12-24T12:00:00Z"), fetchImpl);
    expect(String(fetchImpl.mock.calls[0]?.[0])).toContain(
      "start_date=2026-12-14",
    );
  });

  it("skips events that ended before the run started", async () => {
    const start = new Date(Date.now() - 2 * 86_400_000);
    const end = new Date(Date.now() - 86_400_000);
    const stamp = (date: Date) =>
      date.toISOString().slice(0, 19).replace("T", " ");
    vi.stubGlobal(
      "fetch",
      respond({
        events: [
          {
            ...raw,
            title: "Past Marathon",
            utc_start_date: stamp(start),
            utc_end_date: stamp(end),
          },
        ],
      }),
    );
    expect(await importEvents(source)).toMatchObject({
      fetched: 1,
      stored: 0,
    });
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
