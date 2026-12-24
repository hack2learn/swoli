import { describe, expect, it } from "vitest";
import { splitReflection } from "./reflection.ts";

describe("splitReflection", () => {
  it("keeps short text whole", () => {
    expect(splitReflection("Short one.")).toEqual({
      preview: "Short one.",
      rest: "",
    });
  });

  it("cuts after the last sentence end before the limit", () => {
    const text = "First sentence. Second sentence. Third is much longer.";
    expect(splitReflection(text, 35)).toEqual({
      preview: "First sentence. Second sentence.",
      rest: "Third is much longer.",
    });
  });

  it("falls back to a word break when no sentence ends in range", () => {
    expect(splitReflection("aaaa bbbb cccc dddd", 12)).toEqual({
      preview: "aaaa bbbb",
      rest: "cccc dddd",
    });
  });
});
