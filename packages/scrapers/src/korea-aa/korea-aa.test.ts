import { describe, expect, it } from "vitest";
import { loadKoreaAaMeetings } from "./import.ts";
import { normalizeKoreaAaMeeting } from "./normalize.ts";
import {
  parseOfflinePage,
  parseOnlinePage,
  type KoreaAaRecord,
} from "./parse.ts";

const offlineMeeting = {
  id: "11111111-1111-1111-1111-111111111111",
  day_of_week: "월",
  time: "19:00",
  group_name: "새벽 모임",
  address: "서울 용산구 한남대로 148",
  location: "국제루터교회",
  contact: "010-1234-5678",
  meeting_type: "open",
  is_active: true,
};

const html = `<script>self.__next_f.push([1, ${JSON.stringify(
  JSON.stringify({
    groups: [
      {
        area: "서울",
        meetings: [
          offlineMeeting,
          { ...offlineMeeting, id: "inactive", is_active: false },
          { ...offlineMeeting, id: "bad-day", day_of_week: "?" },
        ],
      },
    ],
  }),
)}])</script><script>self.__next_f.push([1, "not json, ignored"])</script>`;

const onlinePage = `
## 월요일
| 04:50 | [빅북 모임](https://us02web.zoom.us/j/1 "Zoom") | 비공개 |
| 06:00 | [매일의 명상](https://us02web.zoom.us/j/1 "Zoom") |  |
## 화요일
| 19:00 | [같은 이름](https://us02web.zoom.us/j/2) |  |
| 19:00 | [같은 이름](https://us02web.zoom.us/j/3) |  |
`;

const base: KoreaAaRecord = {
  id: "meeting",
  name: "Meeting",
  weekday: 1,
  startTime: "19:00",
  venue: "in_person",
  language: "ko",
  meetingType: "open",
  sourceName: "A.A. Korea",
  sourceUrl: "https://aakorea.org/meetings/nationwide",
  latitude: 37.5665,
  longitude: 126.978,
};

describe("A.A. Korea parsers", () => {
  it("reads active meetings from the next.js payload without contact details", () => {
    const rows = parseOfflinePage(html);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      id: offlineMeeting.id,
      weekday: 1,
      startTime: "19:00",
      venue: "in_person",
      language: "ko",
      meetingType: "open",
      region: "서울",
      locationName: "국제루터교회",
    });
    expect(JSON.stringify(rows)).not.toContain("010-1234-5678");
  });

  it("reads the online markdown table and keeps duplicate names distinct", () => {
    const rows = parseOnlinePage(onlinePage);
    expect(rows).toHaveLength(4);
    expect(rows[0]).toMatchObject({
      weekday: 1,
      startTime: "04:50",
      name: "빅북 모임",
      venue: "online",
      meetingType: "closed",
      onlineUrl: "https://us02web.zoom.us/j/1",
    });
    expect(rows[1]!.meetingType).toBe("open");
    expect(rows[2]!.id).not.toBe(rows[3]!.id);
    expect(rows[3]!.id).toMatch(/-2$/);
  });

  it("fails clearly when the page has no meeting data", () => {
    expect(() => parseOfflinePage("<html></html>")).toThrow(
      "A.A. Korea page has no meeting groups",
    );
  });
});

describe("normalizeKoreaAaMeeting", () => {
  it("normalises a Korean in-person meeting", () => {
    const m = normalizeKoreaAaMeeting({
      ...base,
      address: "서울 용산구 한남대로 148",
      formats: ["women", "lgbtq", "not-a-format"],
    })!;
    expect(m).toMatchObject({
      source: "korea-aa",
      sourceId: "meeting",
      fellowship: "aa",
      startTime: "19:00:00",
      timezone: "Asia/Seoul",
      country: "South Korea",
      languages: ["ko"],
      approximate: false,
    });
    expect(m.formats).toEqual(
      expect.arrayContaining(["open", "women", "lgbtq", "lgbtq_friendly"]),
    );
    expect(m.sourceFormats).toEqual(["open", "women", "lgbtq", "not-a-format"]);
  });

  it("keeps hybrid Zoom details and scrubs notes", () => {
    const m = normalizeKoreaAaMeeting({
      ...base,
      venue: "hybrid",
      language: "en",
      sourceName: "AA Intergroup Korea",
      onlineUrl: "https://us02web.zoom.us/j/3892777966",
      notes: "Call 02-1234-5678 before coming",
    })!;
    expect(m).toMatchObject({
      venue: "hybrid",
      onlineUrl: "https://us02web.zoom.us/j/3892777966",
      languages: ["en"],
      sourceName: "AA Intergroup Korea",
    });
    expect(m.notes).not.toContain("02-1234");
  });

  it("skips listings that cannot be shown", () => {
    expect(normalizeKoreaAaMeeting({ ...base, weekday: 7 })).toBeNull();
    expect(normalizeKoreaAaMeeting({ ...base, startTime: "25:00" })).toBeNull();
    expect(
      normalizeKoreaAaMeeting({ ...base, latitude: null, longitude: null }),
    ).toBeNull();
    expect(
      normalizeKoreaAaMeeting({ ...base, venue: "online", onlineUrl: null }),
    ).toBeNull();
  });
});

describe("committed A.A. Korea snapshot", () => {
  const rows = loadKoreaAaMeetings();

  it("loads all Korean and English listings with unique ids", () => {
    expect(rows).toHaveLength(337);
    expect(new Set(rows.map((r) => r.sourceId)).size).toBe(rows.length);
    expect(rows.every((r) => r.timezone === "Asia/Seoul")).toBe(true);
    expect(rows.every((r) => r.languages.length === 1)).toBe(true);
    expect(rows.some((r) => r.languages.includes("en"))).toBe(true);
    expect(rows.some((r) => r.venue === "online")).toBe(true);
    expect(rows.some((r) => r.venue === "hybrid")).toBe(true);
  });
});
