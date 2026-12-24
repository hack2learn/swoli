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
});
