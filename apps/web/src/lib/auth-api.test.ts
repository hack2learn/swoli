import { describe, expect, it } from "vitest";
import { allowed, allowedEntry } from "./auth-api.ts";

const url = new URL("https://soberwayoflife.org/api/v1/auth/account");
const req = (h: Record<string, string>) =>
  new Request(url, { method: "POST", headers: h });

describe("write access", () => {
  it("accepts a Bearer token and a same-site request", () => {
    expect(allowed(req({ authorization: "Bearer abc" }), url)).toBe(true);
    expect(allowed(req({ origin: url.origin }), url)).toBe(true);
  });

  it("does not trust a forged x-client header", () => {
    expect(allowed(req({ "x-client": "mobile" }), url)).toBe(false);
    expect(
      allowed(
        req({ "x-client": "mobile", origin: "https://evil.example" }),
        url,
      ),
    ).toBe(false);
  });

  it("lets the app reach sign-in without a session, and nobody else", () => {
    expect(allowedEntry(req({ "x-client": "mobile" }), url)).toBe(true);
    expect(allowedEntry(req({ origin: "https://evil.example" }), url)).toBe(
      false,
    );
  });
});
