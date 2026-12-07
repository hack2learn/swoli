import { describe, expect, it } from "vitest";
import { deriveSignals } from "./signals.ts";

const tags = (
  name: string,
  notes: string | null = null,
  formats: Parameters<typeof deriveSignals>[2] = [],
  score?: number | null,
) => deriveSignals(name, notes, formats, score).sort();

describe("secular", () => {
  it("is secular when the source or the text says so, and then also friendly", () => {
    expect(tags("Any Faith or None", null, [], 5)).toEqual([
      "secular",
      "secular_friendly",
    ]);
    expect(tags("Secular Sundays")).toEqual(["secular", "secular_friendly"]);
    expect(tags("Tuesday Night", "A secular meeting for everyone")).toEqual([
      "secular",
      "secular_friendly",
    ]);
    expect(tags("Group", null, ["secular"])).toEqual([
      "secular",
      "secular_friendly",
    ]);
  });

  it("is likely secular-friendly from the source's estimate or from hints in the text", () => {
    expect(tags("Group", null, [], 3)).toEqual(["secular_friendly"]);
    expect(tags("Group", null, [], 4)).toEqual(["secular_friendly"]);
    expect(tags("Group", "Agnostics and atheists welcome")).toEqual([
      "secular_friendly",
    ]);
    expect(tags("Group", "As a group we do not pray")).toEqual([
      "secular_friendly",
    ]);
    expect(tags("Freethinkers Meeting")).toEqual(["secular_friendly"]);
  });

  it("is nothing without a signal, even with a low score", () => {
    expect(tags("Serenity Group", "Big Book study", [], 1)).toEqual([]);
    expect(tags("Serenity Group", null, [], 2)).toEqual([]);
    expect(tags("Serenity Group", null, [], null)).toEqual([]);
  });
});

describe("LGBTQ+", () => {
  it("is friendly when the listing says so", () => {
    expect(tags("Open Door", "LGBTQ+ friendly meeting")).toEqual([
      "lgbtq_friendly",
    ]);
    expect(tags("Open Door", "We are queer-welcoming and inclusive")).toEqual([
      "lgbtq_friendly",
    ]);
    expect(
      tags("Open Door", "All are welcome, including LGBTQ and allies"),
    ).toEqual(["lgbtq_friendly"]);
    expect(tags("Open Door", "All genders welcome")).toEqual([
      "lgbtq_friendly",
    ]);
    expect(tags("Gay-friendly Group")).toEqual(["lgbtq_friendly"]);
  });

  it("counts a meeting for the community as friendly to it", () => {
    expect(tags("Pride Group", null, ["lgbtq"])).toEqual([
      "lgbtq",
      "lgbtq_friendly",
    ]);
  });

  it("is only likely friendly when the name or notes suggest it", () => {
    expect(tags("Rainbow Room")).toEqual(["lgbtq_likely"]);
    expect(tags("Queer Recovery")).toEqual(["lgbtq_likely"]);
    expect(tags("Sunday Night", "Gay and lesbian group")).toEqual([
      "lgbtq_likely",
    ]);
    expect(tags("Sunday Night", "Trans and non-binary folks")).toEqual([
      "lgbtq_likely",
    ]);
  });

  it("is not likely friendly once it is stated outright", () => {
    expect(tags("Rainbow Room", "LGBTQ+ friendly")).toEqual(["lgbtq_friendly"]);
  });

  it("does not match parts of other words", () => {
    expect(
      tags("Transportation Hub Group", "Take the trans-pacific shuttle? no"),
    ).toEqual([]);
    expect(tags("Pregnant Pause")).toEqual([]);
    expect(tags("Gaylord Hall Group")).toEqual([]);
    expect(tags("Pride and Joy")).toEqual([]);
  });

  it("keeps the labels it already had", () => {
    expect(tags("Group", null, ["open", "wheelchair"])).toEqual([
      "open",
      "wheelchair",
    ]);
  });
});
