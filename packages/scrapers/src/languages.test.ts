import { describe, expect, it } from "vitest";
import { buildFormatIndex } from "./formats.ts";
import {
  languagesFromName,
  languagesFromTypes,
  listingLanguage,
} from "./languages.ts";
import { normalizeBmltMeeting, type BmltServer } from "./normalize.ts";
import { normalizeReachoutMeeting } from "./reachout/normalize.ts";

const server: BmltServer = {
  id: "112",
  aggregatorId: "1",
  name: "German-Speaking Region",
  url: "https://example.org/",
};

describe("language names", () => {
  it("reads language names written in the server's own language", () => {
    expect(languagesFromName("Español")).toEqual(["es"]);
    expect(languagesFromName("Englisch")).toEqual(["en"]);
    expect(languagesFromName("Venäjä")).toEqual(["ru"]);
    expect(languagesFromName("Farsi Language")).toEqual(["fa"]);
    expect(languagesFromName("American Sign Language")).toEqual(["ase"]);
  });

  it("finds more than one language", () => {
    expect(languagesFromName("Bilingual (Span/Eng)").sort()).toEqual([
      "en",
      "es",
    ]);
    expect(languagesFromName("Lithuanian/Russian").sort()).toEqual([
      "lt",
      "ru",
    ]);
  });

  it("gives nothing for unknown or vague names", () => {
    expect(languagesFromName("Bi-Lingual")).toEqual([]);
    expect(languagesFromName("")).toEqual([]);
    expect(languagesFromName(undefined)).toEqual([]);
  });

  it("reads Meeting Guide language codes among types", () => {
    expect(languagesFromTypes(["O", "S", "X"])).toEqual(["es"]);
    expect(languagesFromTypes(["ITA", "EN"]).sort()).toEqual(["en", "it"]);
    expect(languagesFromTypes(["O", "C"])).toEqual([]);
  });

  it("reads a listing language", () => {
    expect(listingLanguage("pt")).toBe("pt");
    expect(listingLanguage("PT-br")).toBe("pt");
    expect(listingLanguage("")).toBeNull();
    expect(listingLanguage("klingon!")).toBeNull();
  });
});

describe("meeting languages", () => {
  const index = buildFormatIndex([
    { id: "1", key_string: "Eng", world_id: "LANG", name_string: "Englisch" },
    { id: "2", key_string: "O", world_id: "OPEN", name_string: "Offen" },
  ]);
  const base = {
    source_id: "1",
    meeting_name: "Test",
    weekday_tinyint: "2",
    start_time: "19:00:00",
    latitude: "52.5",
    longitude: "13.4",
    lang_enum: "de",
  };

  it("uses the language of the listing by default", () => {
    expect(
      normalizeBmltMeeting(
        { ...base, format_shared_id_list: "2" },
        server,
        index,
      )!.languages,
    ).toEqual(["de"]);
  });

  it("lets an explicit language type win (English meeting on a German server)", () => {
    expect(
      normalizeBmltMeeting(
        { ...base, format_shared_id_list: "1,2" },
        server,
        index,
      )!.languages,
    ).toEqual(["en"]);
  });

  it("is empty when the source says nothing", () => {
    expect(
      normalizeBmltMeeting({ ...base, lang_enum: "" }, server, index)!
        .languages,
    ).toEqual([]);
  });

  it("reads Reachout language codes", () => {
    const m = normalizeReachoutMeeting({
      slug: "r1",
      name: "Grupo",
      day: 1,
      time: "19:00",
      types: ["O", "S"],
      attendance_option: "in_person",
      latitude: 19.43,
      longitude: -99.13,
      fellowship: "AL-ANON",
    })!;
    expect(m.languages).toEqual(["es"]);
  });

  it("defaults family listings with no language type to English", () => {
    const base = {
      slug: "r2",
      name: "Family group",
      day: 1,
      time: "19:00",
      types: [],
      attendance_option: "in_person" as const,
      latitude: 40.7,
      longitude: -74,
    };
    expect(
      normalizeReachoutMeeting({ ...base, fellowship: "AL-ANON" })!.languages,
    ).toEqual(["en"]);
    expect(
      normalizeReachoutMeeting({ ...base, fellowship: "NA" })!.languages,
    ).toEqual([]);
  });
});
