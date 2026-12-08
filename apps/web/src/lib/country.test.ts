import { describe, expect, it } from "vitest";
import {
  countryFromLanguages,
  countryName,
  countryOptions,
  parseCountryChoice,
  resolveCountry,
} from "./country.ts";

const known = new Set(["US", "MX", "GB", "ES", "BR"]);

describe("parseCountryChoice", () => {
  it("accepts a country code in any case and the other-country choice", () => {
    expect(parseCountryChoice("MX")).toBe("MX");
    expect(parseCountryChoice("mx")).toBe("MX");
    expect(parseCountryChoice("other")).toBe("other");
  });

  it("ignores anything else", () => {
    for (const bad of [
      "",
      null,
      undefined,
      "USA",
      "1A",
      "<script>",
      "o ther",
    ]) {
      expect(parseCountryChoice(bad)).toBeNull();
    }
  });
});

describe("countryFromLanguages", () => {
  it("reads the region from the browser's language", () => {
    expect(countryFromLanguages("es-MX,es;q=0.9,en;q=0.8", known)).toBe("MX");
    expect(countryFromLanguages("en-GB", known)).toBe("GB");
    expect(countryFromLanguages("pt-BR,pt;q=0.9", known)).toBe("BR");
  });

  it("uses the best language first", () => {
    expect(countryFromLanguages("en;q=0.5,es-ES;q=0.9", known)).toBe("ES");
  });

  it("skips regions we have nothing for, and finds the next", () => {
    expect(countryFromLanguages("en-ZZ,en-US;q=0.8", known)).toBe("US");
    expect(countryFromLanguages("en-ZZ", known)).toBeNull();
  });

  it("knows nothing from a language with no region", () => {
    expect(countryFromLanguages("en", known)).toBeNull();
    expect(countryFromLanguages("es,en;q=0.8", known)).toBeNull();
    expect(countryFromLanguages(null, known)).toBeNull();
    expect(countryFromLanguages("", known)).toBeNull();
  });

  it("finds the region after a script", () => {
    expect(countryFromLanguages("zh-Hans-US", known)).toBe("US");
  });
});

describe("resolveCountry", () => {
  it("prefers the address, then the saved choice, then the guess", () => {
    expect(
      resolveCountry({
        param: "gb",
        cookie: "MX",
        acceptLanguage: "es-ES",
        known,
      }),
    ).toEqual({ country: "GB", source: "asked" });
    expect(
      resolveCountry({ cookie: "MX", acceptLanguage: "es-ES", known }),
    ).toEqual({
      country: "MX",
      source: "chosen",
    });
    expect(resolveCountry({ acceptLanguage: "es-ES", known })).toEqual({
      country: "ES",
      source: "guessed",
    });
  });

  it('respects "other country" and stops guessing', () => {
    expect(
      resolveCountry({ cookie: "other", acceptLanguage: "es-ES", known }),
    ).toEqual({
      country: null,
      source: "chosen",
    });
  });

  it("ignores a bad address and falls back", () => {
    expect(
      resolveCountry({ param: "<x>", acceptLanguage: "en-US", known }),
    ).toEqual({
      country: "US",
      source: "guessed",
    });
  });

  it("has no country when nothing is known", () => {
    expect(resolveCountry({ known })).toEqual({
      country: null,
      source: "none",
    });
  });
});

describe("country names", () => {
  it("shows names in the visitor's language", () => {
    expect(countryName("en", "MX")).toBe("Mexico");
    expect(countryName("es", "MX")).toBe("México");
    expect(countryName("es", "DE")).toBe("Alemania");
  });

  it("lists countries sorted by name", () => {
    const names = countryOptions("en", ["US", "MX", "DE"]).map((c) => c.name);
    expect(names).toEqual(["Germany", "Mexico", "United States"]);
  });
});
