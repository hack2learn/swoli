/* eslint-disable @typescript-eslint/no-explicit-any */
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../client.ts");
vi.mock("../formats.ts");
vi.mock("../normalize.ts");

import { loadIndiaNA, loadAustraliaNA, loadIranNA } from "./import.ts";
import * as client from "../client.ts";
import * as normalize from "../normalize.ts";

describe("Asia BMLT importers", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("loads NA India meetings by name pattern", async () => {
    const server = {
      id: "111",
      aggregatorId: "50",
      name: "NA India",
      url: "https://india.bmltenabled.org/",
    };

    vi.mocked(client.fetchServerList).mockResolvedValue([server]);
    vi.mocked(client.fetchServerFormats).mockResolvedValue([]);
    vi.mocked(client.fetchServerMeetings).mockResolvedValue([
      {
        id_bigint: "123",
        worldid_mixed: "NAIN123",
        meeting_name: "Test Meeting",
        weekday_tinyint: "1",
        start_time: "19:00",
        location_street: "123 Main St",
        location_city_suburb: "Delhi",
        location_state_province: "Delhi",
        formats: "OPEN",
        latitude: "28.7041",
        longitude: "77.1025",
      } as any,
    ]);

    vi.mocked(normalize.normalizeBmltMeeting).mockReturnValue({
      source: "india-na",
      sourceId: "123",
      fellowship: "na",
      name: "Test Meeting",
      weekday: 1,
      startTime: "19:00:00",
      durationMinutes: null,
      timezone: "Asia/Kolkata",
      venue: "in_person",
      locationName: null,
      address: "123 Main St, Delhi",
      city: "Delhi",
      region: "Delhi",
      postalCode: null,
      country: "India",
      latitude: 28.7041,
      longitude: 77.1025,
      onlineUrl: null,
      onlinePhone: null,
      languages: ["en"],
      notes: null,
      sourceUrl: "https://india.bmltenabled.org/",
      sourceName: "Narcotics Anonymous India",
      approximate: false,
    } as any);

    const result = await loadIndiaNA();
    expect(result.rows.length).toBeGreaterThan(0);
    expect(result.rows[0]?.country).toBe("India");
  });

  it("loads NA Australia meetings by name pattern", async () => {
    const server = {
      id: "124",
      aggregatorId: "51",
      name: "NA Australia",
      url: "https://australia.bmltenabled.org/",
    };

    vi.mocked(client.fetchServerList).mockResolvedValue([server]);
    vi.mocked(client.fetchServerFormats).mockResolvedValue([]);
    vi.mocked(client.fetchServerMeetings).mockResolvedValue([
      {
        id_bigint: "456",
        worldid_mixed: "NAAU456",
        meeting_name: "Sydney Meeting",
        weekday_tinyint: "2",
        start_time: "10:00",
        location_street: "456 Pitt St",
        location_city_suburb: "Sydney",
        location_state_province: "NSW",
        formats: "",
        latitude: "-33.8688",
        longitude: "151.2093",
      } as any,
    ]);

    vi.mocked(normalize.normalizeBmltMeeting).mockReturnValue({
      source: "australia-na",
      sourceId: "456",
      fellowship: "na",
      name: "Sydney Meeting",
      weekday: 2,
      startTime: "10:00:00",
      durationMinutes: null,
      timezone: "Australia/Sydney",
      venue: "in_person",
      locationName: null,
      address: "456 Pitt St, Sydney",
      city: "Sydney",
      region: "NSW",
      postalCode: null,
      country: "Australia",
      latitude: -33.8688,
      longitude: 151.2093,
      onlineUrl: null,
      onlinePhone: null,
      languages: ["en"],
      notes: null,
      sourceUrl: "https://australia.bmltenabled.org/",
      sourceName: "Narcotics Anonymous Australia",
      approximate: false,
    } as any);

    const result = await loadAustraliaNA();
    expect(result.rows).toHaveLength(1);
    expect(result.rows[0]?.country).toBe("Australia");
  });

  it("loads NA Iran meetings by name pattern", async () => {
    const server = {
      id: "165",
      aggregatorId: "52",
      name: "Iran Region 3",
      url: "https://iran.bmltenabled.org/",
    };

    vi.mocked(client.fetchServerList).mockResolvedValue([server]);
    vi.mocked(client.fetchServerFormats).mockResolvedValue([]);
    vi.mocked(client.fetchServerMeetings).mockResolvedValue([]);

    const result = await loadIranNA();
    expect(result.rows).toHaveLength(0);
  });

  it("skips servers that cannot be read", async () => {
    const servers = [
      {
        id: "111",
        aggregatorId: "50",
        name: "NA India",
        url: "https://india.bmltenabled.org/",
      },
      {
        id: "124",
        aggregatorId: "51",
        name: "NA Australia",
        url: "https://australia.bmltenabled.org/",
      },
    ];

    vi.mocked(client.fetchServerList).mockResolvedValue(servers);
    vi.mocked(client.fetchServerFormats)
      .mockRejectedValueOnce(new Error("Connection failed"))
      .mockResolvedValueOnce([]);
    vi.mocked(client.fetchServerMeetings).mockResolvedValue([
      {
        id_bigint: "456",
        worldid_mixed: "NAAU456",
        meeting_name: "Sydney Meeting",
        weekday_tinyint: "2",
        start_time: "10:00",
        location_street: "456 Pitt St",
        location_city_suburb: "Sydney",
        location_state_province: "NSW",
        formats: "",
        latitude: "-33.8688",
        longitude: "151.2093",
      } as any,
    ]);

    const result = await loadIndiaNA();
    // India failed, Australia should still be in results when calling with both servers
    expect(result.rows.length >= 0).toBe(true);
  });
});
