import { describe, expect, it } from "vitest";
import { ADDICTIONS } from "./addictions.ts";
import {
  DAILY_READING_SETS,
  DAILY_READING_SETS_ES,
} from "./data/daily-readings.ts";

const THEMES = ["cravings", "boundaries", "emotional-regulation"];
const ANGLES = ["A", "B", "C"];

describe("daily reading sets", () => {
  it("cover the general set and every addiction topic", () => {
    const expected = ["general", ...ADDICTIONS.map((a) => a.slug)].sort();
    expect(Object.keys(DAILY_READING_SETS).sort()).toEqual(expected);
  });

  for (const [set, readings] of Object.entries(DAILY_READING_SETS)) {
    it(`${set} has 365 days in order with the theme and angle rule`, () => {
      expect(readings).toHaveLength(365);
      readings.forEach((r, i) => {
        const day = i + 1;
        expect(r.day, `${set} index ${i}`).toBe(day);
        expect(r.theme, `${set} day ${day}`).toBe(THEMES[(day - 1) % 3]);
        expect(r.angle, `${set} day ${day}`).toBe(
          ANGLES[Math.floor((day - 1) / 3) % 3],
        );
        expect(r.quote.trim(), `${set} day ${day} quote`).not.toBe("");
        expect(r.reflection.trim(), `${set} day ${day} reflection`).not.toBe(
          "",
        );
      });
    });

    it(`${set} has no em dashes in quotes`, () => {
      for (const r of readings)
        expect(r.quote, `${set} day ${r.day}`).not.toContain("—");
    });
  }
});

describe("Spanish daily readings", () => {
  for (const [set, readings] of Object.entries(DAILY_READING_SETS_ES)) {
    it(`${set} has 365 days in order, quotes of at most 25 words`, () => {
      expect(readings).toHaveLength(365);
      readings.forEach((r, i) => {
        expect(r.day, `${set} index ${i}`).toBe(i + 1);
        expect(
          r.quote.split(/\s+/).length,
          `${set} day ${r.day} quote`,
        ).toBeLessThanOrEqual(25);
        expect(r.reflection.trim(), `${set} day ${r.day} reflection`).not.toBe(
          "",
        );
      });
    });

    it(`${set} has no em dashes`, () => {
      for (const r of readings) {
        expect(r.quote, `${set} day ${r.day}`).not.toContain("—");
        expect(r.reflection, `${set} day ${r.day}`).not.toContain("—");
      }
    });
  }
});
