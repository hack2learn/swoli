import { describe, expect, it } from "vitest";
import { buildContent, SCHEMA_VERSION } from "../../scripts/export-content.mjs";

describe("mobile content export", () => {
  it("has a stable version for unchanged data", () => {
    const a = buildContent();
    const b = buildContent();
    expect(a.version).toBe(b.version);
    expect(a.schemaVersion).toBe(SCHEMA_VERSION);
    expect(a.activities.length).toBeGreaterThan(0);
    expect(a.activityCities.length).toBeGreaterThan(0);
    expect(a.events.length).toBeGreaterThan(0);
  });
});
