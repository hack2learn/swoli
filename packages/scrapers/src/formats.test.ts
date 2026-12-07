import { describe, expect, it } from "vitest";
import {
  buildFormatIndex,
  isTemporarilyClosed,
  tagsOf,
  worldIdsOf,
} from "./formats.ts";
import { normalizeBmltMeeting, type BmltServer } from "./normalize.ts";

const server: BmltServer = {
  id: "1",
  name: "Test",
  url: "https://example.org/",
};

// Two servers that use the same local letter for different things.
const serverA = buildFormatIndex([
  { id: "1", key_string: "D", world_id: "DISC" },
  { id: "2", key_string: "O", world_id: "OPEN" },
  { id: "3", key_string: "LGBT", world_id: "GL" },
  { id: "4", key_string: "Y", world_id: "Y" },
  { id: "5", key_string: "TC", world_id: "TC" },
  { id: "6", key_string: "SD", world_id: "S-D" },
  { id: "7", key_string: "BT", world_id: "BT" },
  { id: "8", key_string: "X", world_id: "" },
]);
const serverB = buildFormatIndex([
  { id: "9", key_string: "D", world_id: "SPK" },
]);

const base = {
  id_bigint: "1",
  meeting_name: "Test",
  weekday_tinyint: "2",
  start_time: "19:00:00",
  latitude: "40.7",
  longitude: "-74",
};

const tagsFor = (extra: Record<string, string>, index = serverA) =>
  normalizeBmltMeeting({ ...base, ...extra }, server, index)?.formats.sort();

describe("meeting types", () => {
  it("uses the standard code, so the same local letter can mean different things", () => {
    expect(tagsFor({ format_shared_id_list: "1" }, serverA)).toEqual([
      "discussion",
    ]);
    expect(tagsFor({ format_shared_id_list: "9" }, serverB)).toEqual([
      "speaker",
    ]);
  });

  it("maps LGBTQIA+ and young people", () => {
    expect(tagsFor({ format_shared_id_list: "3,4,2" })).toEqual([
      "lgbtq",
      "lgbtq_friendly",
      "open",
      "young_people",
    ]);
  });

  it("maps combined and book-study types", () => {
    expect(tagsFor({ format_shared_id_list: "6" })).toEqual([
      "discussion",
      "speaker",
    ]);
    expect(tagsFor({ format_shared_id_list: "7" })).toEqual(["literature"]);
  });

  it("falls back to local letters when a listing has no type ids", () => {
    expect(tagsFor({ formats: "O, LGBT" })).toEqual([
      "lgbtq",
      "lgbtq_friendly",
      "open",
    ]);
    expect(tagsFor({ formats: "o,y" })).toEqual(["open", "young_people"]);
  });

  it("ignores types it does not know or that have no standard code", () => {
    expect(tagsFor({ format_shared_id_list: "8,999" })).toEqual([]);
  });

  it("skips meetings that are temporarily closed", () => {
    expect(
      normalizeBmltMeeting(
        { ...base, format_shared_id_list: "5,2" },
        server,
        serverA,
      ),
    ).toBeNull();
  });

  it("keeps the source's own letters for reference", () => {
    const m = normalizeBmltMeeting(
      { ...base, formats: "O,LGBT", format_shared_id_list: "2,3" },
      server,
      serverA,
    )!;
    expect(m.sourceFormats).toEqual(["O", "LGBT"]);
  });
});

describe("format helpers", () => {
  it("lists each standard code once", () => {
    expect(worldIdsOf({ format_shared_id_list: "1,1,2" }, serverA)).toEqual([
      "DISC",
      "OPEN",
    ]);
    expect(tagsOf(["BT", "LIT", "JFT"])).toEqual(["literature"]);
  });

  it("detects temporarily closed meetings", () => {
    expect(isTemporarilyClosed(["OPEN", "TC"])).toBe(true);
    expect(isTemporarilyClosed(["OPEN"])).toBe(false);
  });
});
