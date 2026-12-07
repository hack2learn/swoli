import { describe, expect, it } from "vitest";
import { normalizeReachoutMeeting } from "./normalize.ts";
import type { ReachoutMeeting } from "./types.ts";

// Shapes taken from real Reachout responses.
const inPerson: ReachoutMeeting = {
  slug: "reachout-227089",
  name: "12 at 12 AFG",
  day: 4,
  time: "12:00",
  end_time: "13:00",
  timezone: "America/Chicago",
  types: ["C", "X"],
  notes: "Families and friends only (closed)",
  attendance_option: "in_person",
  location: "Summit Place",
  location_notes:
    "Park in the visitors parking lot of the Summit Place building. Meet in Suite 2125",
  address: "6737 W Washington Street, West Allis, WI, 53214",
  city: "West Allis",
  state: "WI",
  postal_code: "53214",
  country: "US",
  latitude: 43.021,
  longitude: -87.9969,
  approximate: "no",
  url: "https://al-anon.org/al-anon-meetings/find-an-al-anon-meeting/",
  fellowship: "AL-ANON",
  source: "Al-Anon Family Groups (al-anon.org meeting search)",
};

const online: ReachoutMeeting = {
  slug: "reachout-9",
  name: "Al-Anon Any Faith or None (AFG, Open)",
  day: 5,
  time: "12:00",
  timezone: "America/Chicago",
  types: ["O", "A", "ONL"],
  attendance_option: "online",
  conference_url: "https://us02web.zoom.us/j/88172415706?pwd=QzlVbW94",
  notes:
    "Connect via Zoom ID 881 7241 5706 · Passcode secular · Passcode embedded in link. · email | report this meeting · write to help@example.org",
  country: null,
  url: "https://www.worldwidesecularmeetings.com",
  fellowship: "AL-ANON",
  source: "Worldwide Secular Meetings (online, all fellowships)",
};

describe("normalizeReachoutMeeting", () => {
  it("normalises an in-person Al-Anon meeting", () => {
    const m = normalizeReachoutMeeting(inPerson)!;
    expect(m).toMatchObject({
      source: "reachout:al-anon",
      sourceId: "reachout-227089",
      fellowship: "al-anon",
      name: "12 at 12 AFG",
      weekday: 4,
      startTime: "12:00:00",
      durationMinutes: 60,
      timezone: "America/Chicago",
      venue: "in_person",
      locationName: "Summit Place",
      address: "6737 W Washington Street",
      city: "West Allis",
      region: "WI",
      postalCode: "53214",
      country: "United States",
      latitude: 43.021,
      longitude: -87.9969,
      approximate: false,
      sourceName: "Al-Anon Family Groups (al-anon.org meeting search)",
    });
    expect(m.formats.sort()).toEqual(["closed", "wheelchair"]);
    expect(m.notes).toContain("Suite 2125");
  });

  it("keeps the meeting ID and passcode of an online meeting but not emails or links", () => {
    const m = normalizeReachoutMeeting(online)!;
    expect(m.venue).toBe("online");
    expect(m.onlineUrl).toBe(
      "https://us02web.zoom.us/j/88172415706?pwd=QzlVbW94",
    );
    expect(m.notes).toContain("881 7241 5706");
    expect(m.notes).toContain("Passcode secular");
    expect(m.notes).not.toContain("@");
    expect(m.country).toBeNull();
    expect(m.formats.sort()).toEqual(["open", "secular", "secular_friendly"]);
  });

  it("finds a time zone from the coordinates when there is none", () => {
    const m = normalizeReachoutMeeting({ ...inPerson, timezone: undefined })!;
    expect(m.timezone).toBe("America/Chicago");
  });

  it("marks a rough position as approximate", () => {
    expect(
      normalizeReachoutMeeting({ ...inPerson, approximate: "yes" })!
        .approximate,
    ).toBe(true);
  });

  it("handles meetings that run past midnight", () => {
    const m = normalizeReachoutMeeting({
      ...inPerson,
      time: "23:30",
      end_time: "00:30",
    })!;
    expect(m.durationMinutes).toBe(60);
  });

  it("skips fellowships we do not list", () => {
    expect(
      normalizeReachoutMeeting({ ...inPerson, fellowship: "WA" }),
    ).toBeNull();
    expect(
      normalizeReachoutMeeting({ ...inPerson, fellowship: undefined }),
    ).toBeNull();
  });

  it("skips listings that cannot be shown or used", () => {
    expect(normalizeReachoutMeeting({ ...inPerson, day: 9 })).toBeNull();
    expect(normalizeReachoutMeeting({ ...inPerson, time: "" })).toBeNull();
    expect(
      normalizeReachoutMeeting({ ...inPerson, latitude: 0, longitude: 0 }),
    ).toBeNull();
    expect(
      normalizeReachoutMeeting({
        ...online,
        conference_url: null,
        conference_phone: null,
      }),
    ).toBeNull();
    expect(
      normalizeReachoutMeeting({ ...inPerson, types: ["O", "TC"] }),
    ).toBeNull();
  });

  it("only accepts http(s) join links, and keeps a dial-in number", () => {
    const m = normalizeReachoutMeeting({
      ...online,
      conference_url: "javascript:alert(1)",
      conference_phone: "+1 929 205 6099,,123#",
    })!;
    expect(m.onlineUrl).toBeNull();
    expect(m.onlinePhone).toBe("+1 929 205 6099,,123#");
  });

  it("does not treat instructions in the phone field as a phone number", () => {
    const m = normalizeReachoutMeeting({
      ...online,
      conference_phone: "Zoom ID 919 108 6501, passcode 1234",
    })!;
    expect(m.onlinePhone).toBeNull();
    expect(m.notes).toContain("passcode 1234");
  });

  it("maps the extra Meeting Guide types and the secular score", () => {
    const m = normalizeReachoutMeeting({
      ...inPerson,
      types: [
        "O",
        "POC",
        "SEN",
        "N",
        "P",
        "DD",
        "FF",
        "OUT",
        "BA",
        "ASL",
        "BV-I",
      ],
      secular_score: 4,
    })!;
    expect(m.formats.sort()).toEqual(
      [
        "blind",
        "children_welcome",
        "deaf",
        "dual_diagnosis",
        "fragrance_free",
        "native_american",
        "open",
        "outdoor",
        "people_of_color",
        "professionals",
        "secular_friendly",
        "seniors",
      ].sort(),
    );
  });

  it("labels secular meetings, by type or by score", () => {
    expect(
      normalizeReachoutMeeting({ ...inPerson, types: ["O", "A"] })!.formats,
    ).toEqual(expect.arrayContaining(["secular", "secular_friendly"]));
    expect(
      normalizeReachoutMeeting({ ...inPerson, secular_score: 5 })!.formats,
    ).toEqual(expect.arrayContaining(["secular", "secular_friendly"]));
    expect(
      normalizeReachoutMeeting({ ...inPerson, secular_score: 2 })!.formats,
    ).not.toContain("secular_friendly");
  });

  it("separates stated from likely LGBTQ+ friendliness", () => {
    expect(
      normalizeReachoutMeeting({ ...inPerson, notes: "LGBTQ+ friendly group" })!
        .formats,
    ).toContain("lgbtq_friendly");
    const likely = normalizeReachoutMeeting({
      ...inPerson,
      name: "Rainbow Room",
    })!;
    expect(likely.formats).toContain("lgbtq_likely");
    expect(likely.formats).not.toContain("lgbtq_friendly");
    expect(
      normalizeReachoutMeeting({ ...inPerson, types: ["C", "LGBTQ"] })!.formats,
    ).toEqual(expect.arrayContaining(["lgbtq", "lgbtq_friendly"]));
  });

  it("removes phone numbers from in-person notes", () => {
    const m = normalizeReachoutMeeting({
      ...inPerson,
      notes: "Call Pat at 414-555-0123 for the door code",
    })!;
    expect(m.notes).not.toContain("414");
  });

  it("maps Meeting Guide types", () => {
    const m = normalizeReachoutMeeting({
      ...inPerson,
      types: [
        "O",
        "LGBTQ",
        "Y",
        "BE",
        "SP",
        "D",
        "ST",
        "MED",
        "CAN",
        "X",
        "ZZZ",
      ],
    })!;
    expect(m.formats.sort()).toEqual([
      "beginners",
      "candlelight",
      "discussion",
      "lgbtq",
      "lgbtq_friendly",
      "meditation",
      "open",
      "speaker",
      "step_study",
      "wheelchair",
      "young_people",
    ]);
  });
});
