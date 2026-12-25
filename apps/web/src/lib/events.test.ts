import type { EventRow, MeetingSummary } from "@swoli/db";
import { EVENTS, type SoberEvent } from "@swoli/resources";
import { describe, expect, it } from "vitest";
import { blendEvents, eventsForMeetingSearch, mergeEvents } from "./events.ts";
import { parseFinderQuery } from "./meeting-query.ts";

const now = new Date("2026-12-20T12:00:00-05:00");

const row = (over: Partial<EventRow>): EventRow => ({
  id: 1,
  source: "nassau",
  sourceId: "1",
  addiction: "alcohol",
  kind: "marathon",
  city: "new-york",
  title: "2026 Christmas Alkathon",
  organization: "Nassau Intergroup",
  startsAt: new Date("2026-12-24T17:00:00-05:00"),
  endsAt: new Date("2026-12-25T23:00:00-05:00"),
  timezone: "America/New_York",
  allDay: false,
  locationName: null,
  borough: null,
  address: "361 Hempstead Tpk, West Hempstead, NY 11552",
  latitude: null,
  longitude: null,
  online: true,
  sourceUrl: "https://nassauintergroup.org/event/x",
  lastSeenAt: now,
  ...over,
});

const slugs = (events: { slug: string }[]) => events.map((e) => e.slug);

describe("mergeEvents", () => {
  it("keeps the hand-written entry over the same imported event", () => {
    const merged = slugs(mergeEvents(EVENTS, [row({})], now));
    expect(merged).toContain("nassau-christmas-alkathon");
    expect(merged).not.toContain("nassau-1");
  });

  it("shows a recurring event once, at its next date", () => {
    const monthly = (sourceId: string, day: string) =>
      row({
        sourceId,
        kind: "workshop",
        title: "Traditions Workshop",
        startsAt: new Date(`${day}T15:00:00Z`),
        endsAt: new Date(`${day}T17:00:00Z`),
      });
    const merged = mergeEvents(
      [],
      [monthly("feb", "2027-02-13"), monthly("jan", "2027-01-09")],
      now,
    );
    expect(slugs(merged)).toEqual(["nassau-jan"]);
  });

  it("is empty once everything has ended", () => {
    expect(mergeEvents(EVENTS, [], new Date("2027-01-05T00:00:00Z"))).toEqual(
      [],
    );
  });
});

describe("eventsForMeetingSearch", () => {
  const search = (params: string) =>
    slugs(
      eventsForMeetingSearch(
        EVENTS,
        parseFinderQuery(new URLSearchParams(params)),
        null,
        ["en"],
        false,
        now,
      ),
    );

  it("keeps marathons inside the radius", () => {
    const found = search("lat=40.66&lng=-73.99&r=10");
    expect(found).toContain("greenwood-christmas-alcathon");
    expect(found).not.toContain("nassau-christmas-alkathon");
  });

  it("offers none to a family search", () => {
    expect(search("venue=online&for=family")).toEqual([]);
  });
});

describe("blendEvents", () => {
  // A Wednesday.
  const wed = new Date("2026-12-23T12:00:00-05:00");
  const meeting = (
    id: number,
    weekday: number,
    startTime: string,
    isFavorite = false,
  ) =>
    ({
      id,
      weekday,
      startTime,
      isFavorite,
      timezone: "America/New_York",
    }) as MeetingSummary;
  const event = (start: string, place?: SoberEvent["place"]): SoberEvent => ({
    ...EVENTS[0]!,
    start,
    end: new Date(Date.parse(start) + 3_600_000).toISOString(),
    timezone: "America/New_York",
    place,
  });
  const friday = event("2026-12-25T09:00:00-05:00");
  const only = { previous: null, isLast: true, point: null };
  const before = (
    meetings: MeetingSummary[],
    e: SoberEvent,
    page: Parameters<typeof blendEvents>[2] = only,
  ) => blendEvents(meetings, [e], page, wed).map((p) => p.before);

  it("places an event by day and time", () => {
    expect(
      before([meeting(1, 5, "08:00"), meeting(2, 5, "10:00")], friday),
    ).toEqual([2]);
  });

  it("counts a meeting earlier today as next week", () => {
    expect(before([meeting(1, 3, "08:00")], friday)).toEqual([1]);
  });

  it("shows each event on exactly one page", () => {
    const all = [meeting(1, 4, "08:00"), meeting(2, 5, "08:00")];
    all.push(meeting(3, 5, "10:00"), meeting(4, 6, "10:00"));
    for (const start of [
      "2026-12-23T18:00:00-05:00",
      "2026-12-25T08:00:00-05:00",
      "2026-12-25T09:00:00-05:00",
      "2026-12-30T09:00:00-05:00",
    ]) {
      const e = event(start);
      const first = before(all.slice(0, 2), e, { ...only, isLast: false });
      const second = before(all.slice(2), e, {
        ...only,
        previous: all[1]!,
      });
      expect([...first, ...second], start).toHaveLength(1);
    }
  });

  it("leaves an event after every meeting to the last page", () => {
    const late = event("2027-01-02T09:00:00-05:00");
    const meetings = [meeting(1, 5, "10:00")];
    expect(before(meetings, late, { ...only, isLast: false })).toEqual([]);
    expect(before(meetings, late)).toEqual([null]);
  });

  it("never goes before a favorite", () => {
    expect(
      before([meeting(1, 6, "10:00", true), meeting(2, 6, "11:00")], friday),
    ).toEqual([2]);
  });

  it("measures the distance from the search point", () => {
    const placed = event("2026-12-25T09:00:00-05:00", {
      name: "Hall",
      address: "1 Main St",
      lat: 40.7,
      lng: -74,
    });
    const point = { lat: 40.8, lng: -74 };
    const km = (e: SoberEvent, from: typeof point | null) =>
      blendEvents([], [e], { ...only, point: from }, wed)[0]!.distanceKm;
    expect(km(placed, point)).toBe(11.1);
    expect(km(placed, null)).toBeNull();
    expect(km(friday, point)).toBeNull();
  });

  it("pins a hearted event above the meetings, on the first page only", () => {
    const late = event("2027-01-02T09:00:00-05:00");
    const page = { ...only, isLast: false, favorites: new Set([late.slug]) };
    const meetings = [meeting(1, 6, "10:00", true), meeting(2, 4, "08:00")];
    expect(before(meetings, late, page)).toEqual([2]);
    expect(before(meetings, late, { ...page, previous: meetings[1]! })).toEqual(
      [],
    );
  });

  it("drops an event that has ended, hearted or not", () => {
    const past = row({
      startsAt: new Date("2026-12-01T10:00:00-05:00"),
      endsAt: new Date("2026-12-01T11:00:00-05:00"),
    });
    expect(mergeEvents([], [past], wed)).toEqual([]);
  });
});
