import { ADDICTIONS } from "@swoli/db";
import { describe, expect, it } from "vitest";
import { LOCALES } from "./locales.ts";
import { getMessages } from "./index.ts";

// Collects every key path, so a missing or extra translation is caught.
function keyPaths(value: unknown, prefix = ""): string[] {
  if (Array.isArray(value)) return [`${prefix}[${value.length}]`];
  if (value && typeof value === "object") {
    return Object.entries(value).flatMap(([key, child]) =>
      keyPaths(child, prefix ? `${prefix}.${key}` : key),
    );
  }
  return [prefix];
}

describe("translations", () => {
  const english = keyPaths(getMessages("en")).sort();

  it.each(LOCALES.map((l) => l.code))(
    "%s has exactly the same keys as English",
    (code) => {
      expect(keyPaths(getMessages(code)).sort()).toEqual(english);
    },
  );

  it.each(LOCALES.map((l) => l.code))(
    "%s names every addiction topic",
    (code) => {
      for (const a of ADDICTIONS) {
        expect(getMessages(code).addictions[a.slug].length).toBeGreaterThan(0);
      }
    },
  );

  it.each(LOCALES.map((l) => l.code))("%s has no empty strings", (code) => {
    const messages = getMessages(code);
    const walk = (value: unknown): void => {
      if (typeof value === "string") expect(value.trim()).not.toBe("");
      else if (Array.isArray(value)) value.forEach(walk);
      else if (value && typeof value === "object")
        Object.values(value).forEach(walk);
    };
    walk(messages);
  });
});
