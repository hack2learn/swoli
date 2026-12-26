import { describe, expect, it } from "vitest";
import { hasCountryScopedContent } from "./resource-categories.ts";

describe("hasCountryScopedContent", () => {
  it("is true for kinds with country-scoped entries", () => {
    expect(hasCountryScopedContent(["helpline"])).toBe(true);
    expect(hasCountryScopedContent(["tool"])).toBe(true);
  });

  it("is false for kinds with only worldwide entries", () => {
    expect(hasCountryScopedContent(["program"])).toBe(false);
    expect(hasCountryScopedContent(["daily"])).toBe(false);
  });
});
