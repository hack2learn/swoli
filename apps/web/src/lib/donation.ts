export const DONATION_HOST = "staging.soberwayoflife.org";

export function isValidDonationAmount(value: number): boolean {
  return Number.isInteger(value) && value >= 1 && value <= 1000;
}

export function venmoUrl(handle: string, amount: number, note: string): string {
  const user = handle.replace(/^@/, "");
  return `https://venmo.com/${user}?txn=pay&amount=${amount}&note=${encodeURIComponent(note)}`;
}

// Donations stay off every host except staging, and until the recipient and donor-notice address are set.
export function donationsVisible(
  hostname: string,
  env: { venmo?: string; zelle?: string; address?: string },
): boolean {
  return (
    hostname === DONATION_HOST &&
    Boolean(env.venmo || env.zelle) &&
    Boolean(env.address)
  );
}
