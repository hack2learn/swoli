import { describe, expect, it } from "vitest";
import { parseAddictionCookie, safeNextPath } from "./preferences.ts";

describe("parseAddictionCookie", () => {
  it("accepts known slugs", () => {
    expect(parseAddictionCookie("alcohol")).toBe("alcohol");
    expect(parseAddictionCookie("sex-and-love")).toBe("sex-and-love");
  });

  it("rejects unknown or missing values", () => {
    expect(parseAddictionCookie(undefined)).toBeNull();
    expect(parseAddictionCookie("")).toBeNull();
    expect(parseAddictionCookie("<script>")).toBeNull();
    expect(parseAddictionCookie("ALCOHOL")).toBeNull();
  });
});

describe("safeNextPath", () => {
  it("keeps local paths", () => {
    expect(safeNextPath("/meetings?day=mon")).toBe("/meetings?day=mon");
  });

  it("falls back to / for anything that could leave the site", () => {
    expect(safeNextPath("https://evil.example")).toBe("/");
    expect(safeNextPath("//evil.example")).toBe("/");
    expect(safeNextPath("/\\evil.example")).toBe("/");
    expect(safeNextPath(undefined)).toBe("/");
    expect(safeNextPath(42)).toBe("/");
  });
});
