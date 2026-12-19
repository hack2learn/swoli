import { solveChallenge, type Challenge, type Solution } from "altcha-lib";
import { deriveKey } from "altcha-lib/algorithms/sha";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { checkCaptcha, newChallenge } from "./captcha.ts";

const secret = "test-secret";

const encode = (value: unknown) =>
  Buffer.from(JSON.stringify(value)).toString("base64");

const memoryClaim = () => {
  const used = new Set<string>();
  return async (id: string) => !used.has(id) && !!used.add(id);
};

describe("checkCaptcha", () => {
  let parameters: Challenge["parameters"];
  let signature: Challenge["signature"];
  let solution: Solution;
  let payload: string;

  beforeAll(async () => {
    const challenge = await newChallenge(secret);
    ({ parameters, signature } = challenge);
    const solved = await solveChallenge({ challenge, deriveKey });
    if (!solved) throw new Error("challenge not solved");
    solution = solved;
    payload = encode({ challenge: { parameters, signature }, solution });
  }, 30_000);

  afterEach(() => {
    vi.useRealTimers();
  });

  it("accepts a solution once and rejects its replay", async () => {
    const claim = memoryClaim();
    expect(await checkCaptcha(payload, { secret, claim })).toBe(true);
    expect(await checkCaptcha(payload, { secret, claim })).toBe(false);
  });

  it("rejects a challenge signed with another secret", async () => {
    expect(
      await checkCaptcha(payload, {
        secret: "other-secret",
        claim: memoryClaim(),
      }),
    ).toBe(false);
  });

  it("rejects a wrong counter", async () => {
    const tampered = encode({
      challenge: { parameters, signature },
      solution: { ...solution, counter: solution.counter + 1 },
    });
    expect(await checkCaptcha(tampered, { secret, claim: memoryClaim() })).toBe(
      false,
    );
  });

  it.each([undefined, "", "%%%", encode({}), "a".repeat(5000)])(
    "rejects malformed payload %#",
    async (bad) => {
      expect(await checkCaptcha(bad, { secret, claim: memoryClaim() })).toBe(
        false,
      );
    },
  );

  it("rejects an expired challenge", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(Date.now() + 31 * 60 * 1000);
    expect(await checkCaptcha(payload, { secret, claim: memoryClaim() })).toBe(
      false,
    );
  });
});
