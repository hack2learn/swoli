import { beforeEach, describe, expect, it, vi } from "vitest";
import { getDailyReading } from "@swoli/db";
import { dailyReading } from "./readings.ts";

vi.mock("@swoli/db", () => ({
  databaseConfigured: () => true,
  describeDbError: (error: unknown) => String(error),
  getDailyReading: vi.fn(),
}));

const row = (quote: string) => ({
  theme: "t",
  angle: "a",
  quote,
  reflection: `reflection ${quote}`,
});
// Drizzle's destructured `[row]` is typed as always present; at runtime it is undefined when no row matches.
const noRow = undefined as never;

// Each test uses its own UTC day: the reading cache is module state and keys on the day.
const day = (n: number) => new Date(Date.UTC(2031, 2, n, 12));

describe("dailyReading", () => {
  beforeEach(() => vi.mocked(getDailyReading).mockReset());

  it("reads the topic's row for today", async () => {
    vi.mocked(getDailyReading).mockImplementation(async (set) =>
      set === "alcohol" ? row("alcohol") : noRow,
    );
    const result = await dailyReading("alcohol", day(10));
    expect(result?.quote).toBe("alcohol");
    expect(result?.date).toBe("2031-03-10");
    expect(getDailyReading).toHaveBeenCalledTimes(1);
    expect(vi.mocked(getDailyReading).mock.calls[0]?.[0]).toBe("alcohol");
  });

  it("reads General when no topic is selected", async () => {
    vi.mocked(getDailyReading).mockResolvedValue(row("general"));
    const result = await dailyReading("general", day(11));
    expect(result?.quote).toBe("general");
    expect(getDailyReading).toHaveBeenCalledTimes(1);
    expect(vi.mocked(getDailyReading).mock.calls[0]?.[0]).toBe("general");
  });

  it("falls back to General when the topic has no row today", async () => {
    vi.mocked(getDailyReading).mockImplementation(async (set) =>
      set === "general" ? row("general") : noRow,
    );
    const result = await dailyReading("alcohol", day(12));
    expect(result?.quote).toBe("general");
    expect(getDailyReading).toHaveBeenCalledTimes(2);
  });

  it("does not share a cached reading between topics on the same day", async () => {
    vi.mocked(getDailyReading).mockImplementation(async (set) => row(set));
    const alcohol = await dailyReading("alcohol", day(13));
    const general = await dailyReading("general", day(13));
    expect(alcohol?.quote).toBe("alcohol");
    expect(general?.quote).toBe("general");
  });

  it("dates the reading by UTC day", async () => {
    vi.mocked(getDailyReading).mockResolvedValue(row("general"));
    const result = await dailyReading(
      "general",
      new Date("2031-03-20T00:10:00Z"),
    );
    expect(result?.date).toBe("2031-03-20");
  });

  it("dates the reading by the requested timezone", async () => {
    vi.mocked(getDailyReading).mockResolvedValue(row("general"));
    // 20:00 UTC on the 20th is already the 21st in Tokyo.
    const result = await dailyReading(
      "general",
      new Date("2031-03-20T20:00:00Z"),
      "en",
      "Asia/Tokyo",
    );
    expect(result?.date).toBe("2031-03-21");
  });

  it("looks up the requested language", async () => {
    vi.mocked(getDailyReading).mockImplementation(async (set, lang) =>
      row(`${set}-${lang}`),
    );
    const result = await dailyReading("alcohol", day(14), "es");
    expect(result?.quote).toBe("alcohol-es");
    expect(vi.mocked(getDailyReading).mock.calls[0]?.[1]).toBe("es");
  });

  it("falls back to the English row when the language has none", async () => {
    vi.mocked(getDailyReading).mockImplementation(async (set, lang) =>
      set === "alcohol" && lang === "en" ? row("alcohol-en") : noRow,
    );
    const result = await dailyReading("alcohol", day(15), "es");
    expect(result?.quote).toBe("alcohol-en");
  });

  it("falls back to the English General row when no topic row exists", async () => {
    vi.mocked(getDailyReading).mockImplementation(async (set, lang) =>
      set === "general" && lang === "en" ? row("general-en") : noRow,
    );
    const result = await dailyReading("alcohol", day(16), "es");
    expect(result?.quote).toBe("general-en");
  });

  it("does not share a cached reading between languages on the same day", async () => {
    vi.mocked(getDailyReading).mockImplementation(async (set, lang) =>
      row(`${set}-${lang}`),
    );
    const en = await dailyReading("alcohol", day(17), "en");
    const es = await dailyReading("alcohol", day(17), "es");
    expect(en?.quote).toBe("alcohol-en");
    expect(es?.quote).toBe("alcohol-es");
  });
});
