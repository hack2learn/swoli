import { beforeEach, describe, expect, it, vi } from "vitest";
import { fetchKoreaNaMeetings } from "./client.ts";
import { geocodeKoreanAddress } from "./geocode.ts";
import { loadKoreaNaMeetings } from "./import.ts";

vi.mock("./client.ts", () => ({ fetchKoreaNaMeetings: vi.fn() }));
vi.mock("./geocode.ts", () => ({ geocodeKoreanAddress: vi.fn() }));

const meeting = (id: number, format: string, address: string) => ({
  id,
  meetingName: `Meeting ${id}`,
  weekday: "monday",
  startTime: "19:00",
  region: "서울",
  venue: "Hall",
  address,
  format,
  isActive: true,
});

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(geocodeKoreanAddress).mockResolvedValue({
    latitude: 37.5665,
    longitude: 126.978,
  });
});

describe("loadKoreaNaMeetings", () => {
  it("geocodes shared addresses once and skips online-only listings", async () => {
    vi.mocked(fetchKoreaNaMeetings).mockResolvedValue([
      meeting(1, "offline", "서울 중구 세종대로 1"),
      meeting(2, "hybrid", "서울 중구 세종대로 1"),
      meeting(3, "online", ""),
    ]);
    const out = await loadKoreaNaMeetings();
    expect(out.fetched).toBe(3);
    expect(out.rows.map((r) => r.sourceId)).toEqual(["1", "2"]);
    expect(geocodeKoreanAddress).toHaveBeenCalledTimes(1);
    expect(out.rows[1]!.venue).toBe("hybrid");
  });

  it("counts listings dropped when no point is found", async () => {
    vi.mocked(fetchKoreaNaMeetings).mockResolvedValue([
      meeting(1, "offline", "없는 주소"),
    ]);
    vi.mocked(geocodeKoreanAddress).mockResolvedValue(null);
    const out = await loadKoreaNaMeetings();
    expect(out.fetched).toBe(1);
    expect(out.rows).toEqual([]);
  });
});
