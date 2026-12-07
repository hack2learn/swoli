import { describe, expect, it } from "vitest";
import { buildFormatIndex } from "./formats.ts";
import { normalizeBmltMeeting, type BmltServer } from "./normalize.ts";
import { dedupe, shouldRemoveStale } from "./run.ts";
import { isSafeServerUrl } from "./client.ts";
import { scrubJoinInfo, scrubNotes } from "./scrub.ts";

const server: BmltServer = {
  id: "112",
  name: "German-Speaking Region",
  url: "https://www.narcotics-anonymous.de/bmlt/",
};

// A type list in the shape of a real GetFormats response.
const formatIndex = buildFormatIndex([
  { id: "10", key_string: "O", world_id: "OPEN", lang: "de" },
  { id: "20", key_string: "WC", world_id: "WCHR", lang: "de" },
  { id: "30", key_string: "en", world_id: "LANG", lang: "de" },
]);

// Shapes taken from real BMLT responses.
const berlin = {
  id_bigint: "164605",
  meeting_name: "Steps on a Sunday",
  weekday_tinyint: "1",
  venue_type: "1",
  start_time: "10:30:00",
  duration_time: "01:00:00",
  time_zone: "Europe/Berlin",
  formats: "O,WC ♿,en",
  format_shared_id_list: "10,20,30",
  lang_enum: "de",
  latitude: "52.5254899",
  longitude: "13.4218728",
  location_text: "Volkssolidarität: Stadtteilzentrum Friedrichshain",
  location_street: "Pauline-Staegemann-Str. 6",
  location_municipality: "Berlin",
  location_postal_code_1: "10249",
  location_nation: "Deutschland",
  comments: "Klingel 2. Stock. Kontakt: Max 0170 1234567 oder max@example.org",
};

const zoomOnly = {
  id_bigint: "9001",
  meeting_name: "Reunião Grupo Virtual Madrugada",
  weekday_tinyint: "4",
  start_time: "03:00:00",
  duration_time: "01:30:00",
  time_zone: "",
  formats: "VM",
  latitude: "-30.0368176",
  longitude: "-51.2089887",
  location_municipality: "Porto Alegre",
  location_nation: "Brasil",
  virtual_meeting_link: "https://zoom.us/j/2249928383",
  virtual_meeting_additional_info:
    "ID 224 992 8383, senha 1234. Dúvidas: grupo@example.org",
};

describe("normalizeBmltMeeting", () => {
  it("normalises an in-person meeting", () => {
    const m = normalizeBmltMeeting(berlin, server, formatIndex)!;
    expect(m).toMatchObject({
      source: "bmlt:112",
      sourceId: "164605",
      fellowship: "na",
      name: "Steps on a Sunday",
      weekday: 0, // Sunday
      startTime: "10:30:00",
      durationMinutes: 60,
      timezone: "Europe/Berlin",
      venue: "in_person",
      city: "Berlin",
      address: "Pauline-Staegemann-Str. 6",
      latitude: 52.5254899,
      longitude: 13.4218728,
      languages: ["de"],
    });
    expect(m.formats.sort()).toEqual(["open", "wheelchair"]);
    expect(m.sourceFormats).toEqual(["O", "WC", "en"]);
  });

  it("removes emails and phone numbers from notes", () => {
    const m = normalizeBmltMeeting(berlin, server)!;
    expect(m.notes).toContain("Klingel 2. Stock");
    expect(m.notes).not.toMatch(/@|0170|1234567/);
  });

  it("finds the time zone from the coordinates when the source has none", () => {
    const m = normalizeBmltMeeting(zoomOnly, { ...server, id: "146" })!;
    expect(m.timezone).toBe("America/Sao_Paulo");
  });

  it("treats a meeting with only a link as online and keeps the join info without emails", () => {
    const m = normalizeBmltMeeting(zoomOnly, server)!;
    expect(m.venue).toBe("online");
    expect(m.onlineUrl).toBe("https://zoom.us/j/2249928383");
    expect(m.notes).toContain("senha 1234");
    expect(m.notes).not.toContain("@");
  });

  it("maps weekdays from BMLT (1 = Sunday) to 0-6", () => {
    expect(
      normalizeBmltMeeting({ ...berlin, weekday_tinyint: "7" }, server)!
        .weekday,
    ).toBe(6);
    expect(
      normalizeBmltMeeting({ ...berlin, weekday_tinyint: "2" }, server)!
        .weekday,
    ).toBe(1);
  });

  it("rejects listings that cannot be shown", () => {
    expect(
      normalizeBmltMeeting({ ...berlin, weekday_tinyint: "0" }, server),
    ).toBeNull();
    expect(
      normalizeBmltMeeting({ ...berlin, weekday_tinyint: "8" }, server),
    ).toBeNull();
    expect(
      normalizeBmltMeeting({ ...berlin, start_time: "25:00:00" }, server),
    ).toBeNull();
    expect(
      normalizeBmltMeeting({ ...berlin, start_time: "" }, server),
    ).toBeNull();
    expect(
      normalizeBmltMeeting({ ...berlin, meeting_name: "  " }, server),
    ).toBeNull();
    expect(
      normalizeBmltMeeting({ ...berlin, id_bigint: "" }, server),
    ).toBeNull();
    // in person without a usable place
    expect(
      normalizeBmltMeeting(
        { ...berlin, latitude: "0", longitude: "0" },
        server,
      ),
    ).toBeNull();
    // online without a way to join
    expect(
      normalizeBmltMeeting(
        { ...zoomOnly, venue_type: "2", virtual_meeting_link: "" },
        server,
      ),
    ).toBeNull();
  });

  it("only accepts http(s) join links", () => {
    const m = normalizeBmltMeeting(
      {
        ...zoomOnly,
        virtual_meeting_link: "javascript:alert(1)",
        phone_meeting_number: "+1 555 0100",
      },
      server,
    )!;
    expect(m.onlineUrl).toBeNull();
    expect(m.onlinePhone).toBe("+1 555 0100");
  });

  it("normalises United States spellings", () => {
    expect(
      normalizeBmltMeeting({ ...berlin, location_nation: "usa" }, server)!
        .country,
    ).toBe("United States");
    expect(
      normalizeBmltMeeting({ ...berlin, location_nation: "US" }, server)!
        .country,
    ).toBe("United States");
    expect(
      normalizeBmltMeeting(
        { ...berlin, location_nation: "Deutschland" },
        server,
      )!.country,
    ).toBe("Deutschland");
  });
});

describe("dial-in numbers", () => {
  it("keeps real numbers and turns instructions in the phone field into notes", () => {
    const base = {
      ...zoomOnly,
      venue_type: "2",
      virtual_meeting_link: "https://zoom.us/j/1",
    };
    const real = normalizeBmltMeeting(
      { ...base, phone_meeting_number: "+1 929 205 6099" },
      server,
    )!;
    expect(real.onlinePhone).toBe("+1 929 205 6099");

    const text = normalizeBmltMeeting(
      { ...base, phone_meeting_number: "Zoom ID 919-108-6501 PW 091999" },
      server,
    )!;
    expect(text.onlinePhone).toBeNull();
    expect(text.notes).toContain("PW 091999");
  });

  it("keeps an online meeting whose only join information is such a note", () => {
    const m = normalizeBmltMeeting(
      {
        ...zoomOnly,
        venue_type: "2",
        virtual_meeting_link: "",
        phone_meeting_number: "Zoom ID 111 222 3333",
      },
      server,
    );
    expect(m?.notes).toContain("111 222 3333");
  });
});

describe("scrub", () => {
  it("drops emails and phone numbers but keeps text", () => {
    expect(scrubNotes("Ring buzzer. Call +1 (415) 555-0100 or a@b.co")).toBe(
      "Ring buzzer. Call or",
    );
    expect(scrubNotes("   ")).toBeNull();
    expect(scrubNotes(null)).toBeNull();
  });

  it("keeps meeting IDs in join info but drops emails and links", () => {
    expect(
      scrubJoinInfo("ID 224 992 8383 pw 12 mail a@b.co https://x.y/z"),
    ).toBe("ID 224 992 8383 pw 12 mail");
  });
});

describe("importer safety", () => {
  it("only fetches plain https hostnames", () => {
    expect(isSafeServerUrl("https://bmlt.naohio.org/main_server/")).toBe(true);
    expect(isSafeServerUrl("http://bmlt.naohio.org/")).toBe(false);
    expect(isSafeServerUrl("https://169.254.169.254/latest/")).toBe(false);
    expect(isSafeServerUrl("https://localhost/")).toBe(false);
    expect(isSafeServerUrl("https://[::1]/")).toBe(false);
    expect(isSafeServerUrl("https://db.internal/")).toBe(false);
    expect(isSafeServerUrl("not a url")).toBe(false);
  });

  it("keeps old listings when a server suddenly returns far fewer meetings", () => {
    expect(shouldRemoveStale(500, 450)).toBe(true);
    expect(shouldRemoveStale(500, 100)).toBe(false);
    expect(shouldRemoveStale(10, 0)).toBe(true); // tiny regions are allowed to shrink
  });

  it("removes duplicate listings", () => {
    const a = normalizeBmltMeeting(berlin, server)!;
    expect(dedupe([a, { ...a }, { ...a, sourceId: "2" }])).toHaveLength(2);
  });
});

describe("control characters", () => {
  it("removes characters Postgres cannot store", () => {
    const m = normalizeBmltMeeting(
      {
        ...berlin,
        meeting_name: "Night\u0000 Owls\u0007",
        comments: "Back\u0000 door",
      },
      server,
    )!;
    expect(m.name).toBe("Night Owls");
    expect(m.notes).toBe("Back door");
  });
});
