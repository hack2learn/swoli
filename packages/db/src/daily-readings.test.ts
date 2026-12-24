import { describe, expect, it } from "vitest";
import { ADDICTIONS } from "./addictions.ts";
import { DAILY_READING_SETS } from "./data/daily-readings.ts";
import { GENERAL_DAILY_READINGS_ES } from "./data/daily-readings-general-es.ts";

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

describe("Spanish general readings", () => {
  it("have 365 days in order, each with a quote of at most 25 words", () => {
    expect(GENERAL_DAILY_READINGS_ES).toHaveLength(365);
    GENERAL_DAILY_READINGS_ES.forEach((r, i) => {
      expect(r.day, `index ${i}`).toBe(i + 1);
      expect(
        r.quote.split(/\s+/).length,
        `day ${r.day} quote`,
      ).toBeLessThanOrEqual(25);
      expect(r.reflection.trim(), `day ${r.day} reflection`).not.toBe("");
    });
  });

  it("have no em dashes", () => {
    for (const r of GENERAL_DAILY_READINGS_ES) {
      expect(r.quote, `day ${r.day}`).not.toContain("—");
      expect(r.reflection, `day ${r.day}`).not.toContain("—");
    }
  });
});
