import { describe, expect, it } from "vitest";
import {
  generateRecoveryCodes,
  hashPassword,
  hashRecoveryCode,
  noteFailure,
  normalizeRecoveryCode,
  normalizeUsername,
  sameOrigin,
  tooManyFailures,
  validPassword,
  verifyPassword,
} from "./auth.ts";

describe("auth", () => {
  it("hashes and verifies passwords with a fresh salt each time", async () => {
    const a = await hashPassword("correct horse battery");
    const b = await hashPassword("correct horse battery");
    expect(a).not.toEqual(b);
    expect(await verifyPassword("correct horse battery", a)).toBe(true);
    expect(await verifyPassword("wrong horse battery", a)).toBe(false);
    expect(a).not.toContain("correct horse");
  });

  it("checks usernames and passwords", () => {
    expect(normalizeUsername("  River_9 ")).toBe("river_9");
    expect(normalizeUsername("ab")).toBeNull();
    expect(normalizeUsername("has space")).toBeNull();
    expect(normalizeUsername(5)).toBeNull();
    expect(validPassword("short")).toBe(false);
    expect(validPassword("long enough pass")).toBe(true);
  });

  it("makes ten different recovery codes that match however they are typed", () => {
    const codes = generateRecoveryCodes();
    expect(new Set(codes).size).toBe(10);
    expect(codes[0]).toMatch(/^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/);
    expect(hashRecoveryCode(codes[0].toLowerCase().replace(/-/g, " "))).toBe(
      hashRecoveryCode(codes[0]),
    );
    expect(normalizeRecoveryCode("nope")).toBeNull();
  });

  it("blocks after repeated failures and forgets them later", () => {
    const key = "login:test";
    for (let i = 0; i < 8; i++) noteFailure(key, 1000);
    expect(tooManyFailures(key, 2000)).toBe(true);
    expect(tooManyFailures(key, 1000 + 16 * 60 * 1000)).toBe(false);
  });

  it("only accepts requests from this site", () => {
    const url = new URL("https://staging.soberwayoflife.org/api/v1/auth/login");
    const req = (h: Record<string, string>) =>
      new Request(url, { method: "POST", headers: h });
    expect(sameOrigin(req({ origin: url.origin }), url)).toBe(true);
    expect(sameOrigin(req({ origin: "https://evil.example" }), url)).toBe(
      false,
    );
    expect(sameOrigin(req({}), url)).toBe(false);
  });
});
