import { describe, expect, it } from "vitest";
import { ADDICTIONS } from "./addictions.ts";
import { FELLOWSHIPS, REACHOUT_CODES } from "./fellowships.ts";

describe("fellowships", () => {
  it("only cover known addiction topics, and at least one", () => {
    const known = new Set<string>(ADDICTIONS.map((a) => a.slug));
    for (const f of FELLOWSHIPS) {
      expect(f.addictions.length, f.slug).toBeGreaterThan(0);
      for (const a of f.addictions)
        expect(known.has(a), `${f.slug}: ${a}`).toBe(true);
    }
  });

  it("have unique slugs and Reachout codes", () => {
    expect(new Set(FELLOWSHIPS.map((f) => f.slug)).size).toBe(
      FELLOWSHIPS.length,
    );
    expect(new Set(REACHOUT_CODES).size).toBe(REACHOUT_CODES.length);
  });

  it("use slugs that match their Reachout code", () => {
    for (const f of FELLOWSHIPS)
      if (f.reachout) expect(f.slug).toBe(f.reachout.toLowerCase());
  });

  it("read Narcotics Anonymous from its own servers, not Reachout", () => {
    expect(REACHOUT_CODES).not.toContain("NA");
    expect(REACHOUT_CODES).toContain("AA");
  });
});
