import { ADDICTIONS } from "@swoli/db";
import { describe, expect, it } from "vitest";
import {
  COPING_GUIDES,
  THERAPIES,
  copingGuidesFor,
  findCopingGuide,
  therapiesFor,
} from "./index.ts";

const texts = () => [
  ...COPING_GUIDES.flatMap((g) => [
    g.title,
    g.summary,
    g.intro,
    g.closing,
    ...g.steps,
  ]),
  ...THERAPIES.flatMap((t) => [t.name, t.summary]),
];

describe("coping guides and therapies", () => {
  it("have unique slugs", () => {
    for (const list of [COPING_GUIDES, THERAPIES]) {
      const slugs = list.map((x) => x.slug);
      expect(new Set(slugs).size).toBe(slugs.length);
      for (const s of slugs) expect(s).toMatch(/^[a-z0-9-]+$/);
    }
  });

  it("are written in English and Spanish, with no empty text", () => {
    for (const t of texts()) {
      expect(t.en.trim().length).toBeGreaterThan(0);
      expect(t["es"]?.trim().length).toBeGreaterThan(0);
    }
  });

  it("name site topics that exist", () => {
    const valid = ADDICTIONS.map((a) => a.slug as string);
    for (const x of [...COPING_GUIDES, ...THERAPIES]) {
      if (x.topics !== "all")
        for (const t of x.topics) expect(valid).toContain(t);
    }
  });

  it("link therapies to https pages and carry a check date", () => {
    for (const t of THERAPIES) {
      expect(t.url).toMatch(/^https:\/\//);
      expect(t.source.length).toBeGreaterThan(0);
      expect(t.verified).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it("hide guides that have not been reviewed from the public", () => {
    const all = copingGuidesFor(null, true);
    const publicGuides = copingGuidesFor(null, false);
    expect(all).toHaveLength(COPING_GUIDES.length);
    expect(publicGuides.every((g) => g.reviewed)).toBe(true);
    const draft = COPING_GUIDES.find((g) => !g.reviewed);
    if (draft) {
      expect(findCopingGuide(draft.slug, false)).toBeUndefined();
      expect(findCopingGuide(draft.slug, true)).toBeDefined();
    }
  });

  it("keep medication-assisted treatment to substance topics", () => {
    const gambling = therapiesFor("gambling").map((t) => t.slug);
    expect(gambling).toContain("cbt");
    expect(gambling).not.toContain("medication-assisted-treatment");
    expect(therapiesFor("alcohol").map((t) => t.slug)).toContain(
      "medication-assisted-treatment",
    );
  });
});
