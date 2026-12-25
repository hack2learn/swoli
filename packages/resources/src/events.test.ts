import { describe, expect, it } from "vitest";
import { EVENTS, boroughOf, forTopic, upcomingEvents } from "./events.ts";

describe("events", () => {
  it("has well-formed entries", () => {
    expect(new Set(EVENTS.map((e) => e.slug)).size).toBe(EVENTS.length);
    for (const e of EVENTS) {
      expect(Date.parse(e.end), e.slug).toBeGreaterThan(Date.parse(e.start));
      expect(e.url, e.slug).toMatch(/^https:\/\//);
      if (e.online) expect(e.online.url, e.slug).toMatch(/^https:\/\//);
      expect(e.place ?? e.online, e.slug).toBeDefined();
      for (const text of [e.name, e.when, e.summary, e.cost]) {
        if (!text) continue;
        expect(text.en, e.slug).toBeTruthy();
        expect(text.es, e.slug).toBeTruthy();
      }
    }
  });

  it("hides an event from the instant it ends", () => {
    const event = EVENTS[0]!;
    const end = Date.parse(event.end);
    expect(upcomingEvents([event], new Date(end - 1))).toEqual([event]);
    expect(upcomingEvents([event], new Date(end))).toEqual([]);
  });

  it("orders by start and empties after the holidays", () => {
    const starts = upcomingEvents(
      EVENTS,
      new Date("2026-12-01T00:00:00-05:00"),
    ).map((e) => Date.parse(e.start));
    expect(starts).toEqual([...starts].sort((a, b) => a - b));
    expect(
      upcomingEvents(EVENTS, new Date("2027-01-02T12:00:00-05:00")),
    ).toEqual([]);
  });

  it("matches a topic, and events without one match every topic", () => {
    const aa = EVENTS.find((e) => e.topic === "alcohol")!;
    const any = EVENTS.find((e) => !e.topic)!;
    expect(forTopic(aa, null)).toBe(true);
    expect(forTopic(aa, "alcohol")).toBe(true);
    expect(forTopic(aa, "gambling")).toBe(false);
    expect(forTopic(any, "gambling")).toBe(true);
  });

  it("derives the NYC borough from the postal code, none outside the five", () => {
    expect(boroughOf("155 Sullivan Street, New York, NY 10012")).toBe(
      "manhattan",
    );
    expect(boroughOf("Brooklyn, NY 11215")).toBe("brooklyn");
    expect(boroughOf("Hastings-on-Hudson, NY 10706")).toBeUndefined();
    expect(boroughOf("West Hempstead, NY 11552")).toBeUndefined();
    expect(boroughOf("Newark, NJ 07102")).toBeUndefined();
    expect(boroughOf(null)).toBeUndefined();
  });
});
