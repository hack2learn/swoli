import { describe, expect, it } from "vitest";
import {
  donationsVisible,
  isValidDonationAmount,
  venmoUrl,
} from "./donation.ts";

describe("venmoUrl", () => {
  it("builds a prefilled pay link and strips a leading @", () => {
    expect(venmoUrl("@sober-way", 5, "Donation to Sober Way of Life")).toBe(
      "https://venmo.com/sober-way?txn=pay&amount=5&note=Donation%20to%20Sober%20Way%20of%20Life",
    );
  });
});

describe("isValidDonationAmount", () => {
  it("accepts whole dollars from 1 to 1000", () => {
    for (const n of [1, 3, 5, 10, 1000]) {
      expect(isValidDonationAmount(n)).toBe(true);
    }
  });

  it("rejects zero, negatives, fractions, amounts over 1000, and NaN", () => {
    for (const n of [0, -1, 1.5, 1001, NaN]) {
      expect(isValidDonationAmount(n)).toBe(false);
    }
  });
});

describe("donationsVisible", () => {
  it("shows only on staging when a recipient and address are configured", () => {
    expect(
      donationsVisible("staging.soberwayoflife.org", {
        venmo: "x",
        address: "1 Main St",
      }),
    ).toBe(true);
    expect(
      donationsVisible("staging.soberwayoflife.org", {
        zelle: "a@b.c",
        address: "1 Main St",
      }),
    ).toBe(true);
  });

  it("hides on production, without a recipient, or without the donor-notice address", () => {
    expect(
      donationsVisible("soberwayoflife.org", {
        venmo: "x",
        zelle: "a@b.c",
        address: "1 Main St",
      }),
    ).toBe(false);
    expect(
      donationsVisible("staging.soberwayoflife.org", { address: "1 Main St" }),
    ).toBe(false);
    expect(donationsVisible("staging.soberwayoflife.org", { venmo: "x" })).toBe(
      false,
    );
  });
});
