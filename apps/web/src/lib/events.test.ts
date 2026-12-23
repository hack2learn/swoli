import type { EventRow } from "@swoli/db";
import { EVENTS } from "@swoli/resources";
import { describe, expect, it } from "vitest";
import { eventsForMeetingSearch, mergeEvents } from "./events.ts";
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
