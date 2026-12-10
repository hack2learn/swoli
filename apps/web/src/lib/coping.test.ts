import { describe, expect, it } from "vitest";
import { showDrafts } from "./coping.ts";

describe("showDrafts", () => {
  it("is on for staging and local development only", () => {
    expect(showDrafts("staging.soberwayoflife.org")).toBe(true);
    expect(showDrafts("localhost")).toBe(true);
    expect(showDrafts("soberwayoflife.org")).toBe(false);
    expect(showDrafts("www.soberwayoflife.org")).toBe(false);
  });
});
