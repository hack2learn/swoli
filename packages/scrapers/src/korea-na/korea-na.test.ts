import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchKoreaNaMeetings, type KoreaNaMeeting } from "./client.ts";
import { geocodeKoreanAddress, koreanAddressQueries } from "./geocode.ts";
import { normalizeKoreaNaMeeting } from "./normalize.ts";

const raw: KoreaNaMeeting = {
  id: 9,
  meetingName: "무지개 NA",
  weekday: "monday",
  startTime: "19:00",
  region: "서울",
  venue: "성동구 무지개 회관",
  address: "서울 성동구 성수이로 1",
  format: "offline",
  note: "성소수자 모임, 연락 010-1234-5678",
  isPublic: true,
  isActive: true,
  sourceUrl: "https://nakorea.org/meetings",
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("normalizeKoreaNaMeeting", () => {
  const point = { latitude: 37.5665, longitude: 126.978 };

  it("normalises an in-person meeting and marks the coarse position", () => {
    const m = normalizeKoreaNaMeeting(raw, point)!;
    expect(m).toMatchObject({
      source: "korea-na",
      sourceId: "9",
      fellowship: "na",
      name: "무지개 NA",
      weekday: 1,
      startTime: "19:00:00",
      durationMinutes: null,
      timezone: "Asia/Seoul",
      venue: "in_person",
      locationName: "성동구 무지개 회관",
      address: "서울 성동구 성수이로 1",
      region: "서울",
      country: "South Korea",
      latitude: 37.5665,
      longitude: 126.978,
      approximate: true,
      languages: ["ko"],
      sourceName: "Narcotics Anonymous Korea",
    });
    expect(m.formats).toEqual(
      expect.arrayContaining(["open", "lgbtq", "lgbtq_friendly"]),
    );
    expect(m.notes).not.toContain("010-1234-5678");
  });

  it("recognises women's and English-language meetings", () => {
    const women = normalizeKoreaNaMeeting(
      {
        ...raw,
        meetingName: "여성 NA 모임",
        note: "여성 NA 모임",
        isPublic: false,
      },
      point,
    )!;
    expect(women.formats).toEqual(expect.arrayContaining(["women"]));
    expect(women.formats).not.toContain("open");
    const english = normalizeKoreaNaMeeting(
      { ...raw, meetingName: "International NA", note: "영어 모임" },
      point,
    )!;
    expect(english.languages).toEqual(["en"]);
  });

  it("skips listings without a point, join details, or valid data", () => {
    expect(normalizeKoreaNaMeeting(raw, null)).toBeNull();
    expect(
      normalizeKoreaNaMeeting({ ...raw, format: "online" }, null),
    ).toBeNull();
    expect(
      normalizeKoreaNaMeeting({ ...raw, isActive: false }, point),
    ).toBeNull();
    expect(
      normalizeKoreaNaMeeting({ ...raw, weekday: "funday" }, point),
    ).toBeNull();
    expect(
      normalizeKoreaNaMeeting({ ...raw, format: "somewhere" }, point),
    ).toBeNull();
  });
});

describe("koreanAddressQueries", () => {
  it("tries the road address before broader fallbacks", () => {
    expect(
      koreanAddressQueries({
        region: "부산광역시",
        address: "부산광역시 남구 대청로 99번길 5-1, 2층",
        venue: "작은 모임방",
      }),
    ).toEqual([
      "부산광역시 남구 대청로 99번길 5-1",
      "부산광역시 작은 모임방",
      "부산광역시 남구",
      "부산광역시",
    ]);
  });

  it("adds the region when the address omits it", () => {
    const queries = koreanAddressQueries({
      region: "서울특별시",
      address: "강남구보건소 5층 3회의실",
    });
    expect(queries).toContain("서울특별시 강남구보건소 5층 3회의실");
    expect(queries).toContain("서울특별시 강남구");
  });
});

describe("geocodeKoreanAddress", () => {
  it("searches Nominatim for the first usable Korean result", async () => {
    const urls: URL[] = [];
    const fetchImpl = vi.fn(async (input: URL | RequestInfo) => {
      urls.push(new URL(String(input)));
      if (urls.length === 1) return new Response("[]");
      return new Response(JSON.stringify([{ lat: "37.5665", lon: "126.978" }]));
    }) as typeof fetch;

    const point = await geocodeKoreanAddress(
      { region: "서울", address: "서울 중구 세종대로 1" },
      { fetchImpl, spacingMs: 0 },
    );
    expect(point).toEqual({ latitude: 37.5665, longitude: 126.978 });
    expect(urls).toHaveLength(2);
    expect(urls[0]!.searchParams.get("q")).toBe("서울 중구 세종대로 1");
    expect(urls[1]!.hostname).toBe("nominatim.openstreetmap.org");
    expect(urls[1]!.searchParams.get("countrycodes")).toBe("kr");
    expect(urls[1]!.searchParams.get("q")).toBe("서울 중구");
  });

  it("rejects a result outside Korea and keeps trying", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify([{ lat: "13.7563", lon: "100.5018" }])),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify([{ lat: "37.5665", lon: "126.978" }])),
      );
    const point = await geocodeKoreanAddress(
      { region: "서울", address: "서울 중구 세종대로 1" },
      { fetchImpl, spacingMs: 0 },
    );
    expect(point).toEqual({ latitude: 37.5665, longitude: 126.978 });
  });

  it("throws on service errors and returns null when nothing matches", async () => {
    const errorFetch = vi
      .fn()
      .mockResolvedValue(new Response("busy", { status: 503 }));
    await expect(
      geocodeKoreanAddress(
        { region: "서울", address: "서울 중구 세종대로 1" },
        { fetchImpl: errorFetch, spacingMs: 0 },
      ),
    ).rejects.toThrow("Nominatim HTTP 503");

    const emptyFetch = vi
      .fn()
      .mockImplementation(async () => new Response("[]"));
    await expect(
      geocodeKoreanAddress(
        { region: "서울", address: "없는 주소 1" },
        { fetchImpl: emptyFetch, spacingMs: 0 },
      ),
    ).resolves.toBeNull();
    expect(
      await geocodeKoreanAddress({}, { fetchImpl: emptyFetch, spacingMs: 0 }),
    ).toBeNull();
  });
});

describe("fetchKoreaNaMeetings", () => {
  it("reads the public tRPC list", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify({ result: { data: { json: [raw] } } })),
      );
    vi.stubGlobal("fetch", fetchMock);
    await expect(fetchKoreaNaMeetings()).resolves.toEqual([raw]);
    expect(fetchMock).toHaveBeenCalledWith(
      "https://nakorea.org/api/trpc/meeting.list",
      expect.objectContaining({
        headers: expect.objectContaining({
          "User-Agent":
            "SoberWayOfLife-importer/0.1 (+https://soberwayoflife.org)",
        }),
      }),
    );
  });

  it("fails on HTTP and shape errors", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("nope", { status: 500 })),
    );
    await expect(fetchKoreaNaMeetings()).rejects.toThrow("Korea NA HTTP 500");

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(JSON.stringify({ result: {} }))),
    );
    await expect(fetchKoreaNaMeetings()).rejects.toThrow(
      "Unexpected Korea NA response",
    );
  });
});
