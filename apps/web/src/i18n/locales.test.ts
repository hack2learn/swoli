import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  LOCALES,
  localePath,
  negotiateLocale,
  parseAcceptLanguage,
  splitLocale,
} from "./locales.ts";

describe("parseAcceptLanguage", () => {
  it("orders by quality and keeps header order for ties", () => {
    expect(parseAcceptLanguage("fr;q=0.5, es-MX, en;q=0.8")).toEqual([
      "es-mx",
      "en",
      "fr",
    ]);
  });

  it("ignores wildcards, zero quality and garbage", () => {
    expect(parseAcceptLanguage("*, de;q=0, es;q=abc, ,  ;q=1")).toEqual([]);
    expect(parseAcceptLanguage(null)).toEqual([]);
    expect(parseAcceptLanguage("")).toEqual([]);
  });
});

describe("negotiateLocale", () => {
  it("uses the browser language by its primary subtag", () => {
    expect(negotiateLocale("es-MX,es;q=0.9,en;q=0.8")).toBe("es");
    expect(negotiateLocale("ES-ar")).toBe("es");
  });

  it("skips unsupported languages and takes the next supported one", () => {
    expect(negotiateLocale("fr-FR,fr;q=0.9,es;q=0.8")).toBe("es");
  });

  it("falls back to English", () => {
    expect(negotiateLocale("fr-FR,de;q=0.9")).toBe("en");
    expect(negotiateLocale(undefined)).toBe("en");
  });

  it("prefers an English-first browser over later Spanish", () => {
    expect(negotiateLocale("en-US,en;q=0.9,es;q=0.8")).toBe("en");
  });

  it("lets the saved choice win over the browser", () => {
    expect(negotiateLocale("es-MX", "en")).toBe("en");
    expect(negotiateLocale("en-US", "es")).toBe("es");
  });

  it("ignores an invalid saved choice", () => {
    expect(negotiateLocale("es", "klingon")).toBe("es");
    expect(negotiateLocale("fr", "<script>")).toBe("en");
  });
});

describe("splitLocale / localePath", () => {
  it("splits a prefixed path", () => {
    expect(splitLocale("/es/about")).toEqual({ locale: "es", path: "/about" });
    expect(splitLocale("/es")).toEqual({ locale: "es", path: "/" });
    expect(splitLocale("/es/")).toEqual({ locale: "es", path: "/" });
  });

  it("leaves other paths alone", () => {
    expect(splitLocale("/about")).toEqual({ locale: null, path: "/about" });
    expect(splitLocale("/espanol/about")).toEqual({
      locale: null,
      path: "/espanol/about",
    });
    expect(splitLocale("/")).toEqual({ locale: null, path: "/" });
  });

  it("builds localized paths", () => {
    expect(localePath("es", "/about")).toBe("/es/about");
    expect(localePath("en", "/")).toBe("/");
    expect(localePath("en", "/about")).toBe("/about");
    expect(localePath("es", "meetings")).toBe("/es/meetings");
  });
});

describe("flags", () => {
  it("has a flag file for every language", () => {
    for (const l of LOCALES) {
      expect(
        existsSync(
          new URL(`../../public/images/flags/${l.flag}.svg`, import.meta.url),
        ),
      ).toBe(true);
    }
  });
});
