import { describe, expect, it } from "vitest";
import { fitOffset } from "./menu-fit.ts";

describe("fitOffset", () => {
  it("leaves a pop-up that fits alone", () => {
    expect(fitOffset(72, 344, 360)).toBe(0);
    expect(fitOffset(8, 352, 360)).toBe(0);
  });

  it("slides it right when it sticks out on the left", () => {
    expect(fitOffset(-78, 194, 320)).toBe(86);
    expect(fitOffset(2, 274, 360)).toBe(6);
  });

  it("slides it left when it sticks out on the right", () => {
    expect(fitOffset(100, 400, 360)).toBe(-48);
  });

  it("lines it up with the left margin when it is wider than the screen", () => {
    expect(fitOffset(-40, 420, 360)).toBe(48);
  });
});
