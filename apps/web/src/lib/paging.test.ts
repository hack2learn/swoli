import { describe, expect, it } from "vitest";
import { valueLabels, plainTags } from "./labels.ts";
import {
  pageCount,
  pageHref,
  pageRange,
  pageWindow,
  parsePaging,
} from "./paging.ts";

const parse = (qs: string) => parsePaging(new URLSearchParams(qs));

describe("parsePaging", () => {
  it("defaults to 25 per page, page 1", () => {
    expect(parse("")).toEqual({ size: 25, page: 1 });
  });

  it("accepts the offered sizes and sensible pages", () => {
    expect(parse("n=50&page=3")).toEqual({ size: 50, page: 3 });
    expect(parse("n=100")).toEqual({ size: 100, page: 1 });
  });

  it("ignores anything else", () => {
    expect(parse("n=7&page=0")).toEqual({ size: 25, page: 1 });
    expect(parse("n=1000&page=-2")).toEqual({ size: 25, page: 1 });
    expect(parse("n=abc&page=1.5")).toEqual({ size: 25, page: 1 });
    expect(parse("page=99999999")).toEqual({ size: 25, page: 1 });
  });
});

describe("page arithmetic", () => {
  it("counts pages and ranges", () => {
    expect(pageCount(0, 25)).toBe(1);
    expect(pageCount(25, 25)).toBe(1);
    expect(pageCount(26, 25)).toBe(2);
    expect(pageRange(1, 25, 60)).toEqual({ from: 1, to: 25 });
    expect(pageRange(3, 25, 60)).toEqual({ from: 51, to: 60 });
    expect(pageRange(1, 25, 0)).toEqual({ from: 0, to: 0 });
  });

  it("shows the first, last and nearby pages", () => {
    expect(pageWindow(1, 1)).toEqual([1]);
    expect(pageWindow(2, 3)).toEqual([1, 2, 3]);
    expect(pageWindow(6, 12)).toEqual([1, "…", 5, 6, 7, "…", 12]);
    expect(pageWindow(1, 12)).toEqual([1, 2, "…", 12]);
    expect(pageWindow(12, 12)).toEqual([1, "…", 11, 12]);
    expect(pageWindow(4, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });
});

describe("pageHref", () => {
  const url = new URL(
    "https://x.test/en/meetings?lat=1&lng=2&day=1&day=3&n=50&page=2",
  );

  it("keeps every other setting", () => {
    expect(pageHref(url, 3)).toBe(
      "/en/meetings?lat=1&lng=2&day=1&day=3&n=50&page=3",
    );
  });

  it("drops the page for page 1 and the default size", () => {
    expect(pageHref(url, 1)).toBe("/en/meetings?lat=1&lng=2&day=1&day=3&n=50");
    expect(pageHref(url, 1, 25)).toBe("/en/meetings?lat=1&lng=2&day=1&day=3");
  });

  it("changes the size and starts again", () => {
    expect(pageHref(url, 1, 100)).toBe(
      "/en/meetings?lat=1&lng=2&day=1&day=3&n=100",
    );
  });
});

describe("highlighted labels", () => {
  it("shows the stronger label instead of the ones it implies", () => {
    expect(valueLabels(["secular", "secular_friendly"])).toEqual(["secular"]);
    expect(valueLabels(["secular_friendly"])).toEqual(["secular_friendly"]);
    expect(valueLabels(["lgbtq", "lgbtq_friendly"])).toEqual(["lgbtq"]);
    expect(valueLabels(["lgbtq_friendly"])).toEqual(["lgbtq_friendly"]);
    expect(valueLabels(["lgbtq_likely"])).toEqual(["lgbtq_likely"]);
  });

  it("combines labels and adds family friendly", () => {
    expect(
      valueLabels(["secular", "lgbtq_likely", "children_welcome", "open"]),
    ).toEqual(["secular", "lgbtq_likely", "children_welcome"]);
    expect(valueLabels(["open", "closed"])).toEqual([]);
  });

  it("keeps the other tags as plain tags", () => {
    expect(
      plainTags([
        "open",
        "secular",
        "lgbtq_friendly",
        "wheelchair",
        "children_welcome",
        "speaker",
      ]),
    ).toEqual(["open", "wheelchair", "speaker"]);
  });
});
