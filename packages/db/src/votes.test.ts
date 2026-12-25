import { describe, expect, it } from "vitest";
import { nextVote } from "./votes.ts";

describe("nextVote", () => {
  it("sets a new up or down vote", () => {
    expect(nextVote(0, 1)).toBe(1);
    expect(nextVote(0, -1)).toBe(-1);
  });

  it("switches direction when the other direction is asked for", () => {
    expect(nextVote(1, -1)).toBe(-1);
    expect(nextVote(-1, 1)).toBe(1);
  });

  it("toggles off when the same direction is asked for again", () => {
    expect(nextVote(1, 1)).toBe(0);
    expect(nextVote(-1, -1)).toBe(0);
  });

  it("clears on request", () => {
    expect(nextVote(1, 0)).toBe(0);
    expect(nextVote(-1, 0)).toBe(0);
    expect(nextVote(0, 0)).toBe(0);
  });
});
