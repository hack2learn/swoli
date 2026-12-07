const EMAIL = /[^\s@]+@[^\s@]+\.[^\s@]+/g;
// Phone-number-like runs of digits, so personal contact numbers never reach the site.
const PHONE = /\+?\(?\d[\d\s().-]{7,}\d/g;
const URL_IN_TEXT = /https?:\/\/\S+/g;

/** Meeting notes are free text written by volunteers: remove emails and phone numbers, keep the rest. */
export function scrubNotes(
  text: string | null | undefined,
  maxLength = 600,
): string | null {
  if (!text) return null;
  const cleaned = text
    .replace(EMAIL, "")
    .replace(PHONE, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\s*\n\s*/g, "\n")
    .trim();
  if (!cleaned) return null;
  return cleaned.length > maxLength
    ? `${cleaned.slice(0, maxLength - 1)}…`
    : cleaned;
}

/** Instructions for joining online (meeting ID, passcode) are kept, but email addresses are removed. */
export function scrubJoinInfo(
  text: string | null | undefined,
  maxLength = 300,
): string | null {
  if (!text) return null;
  const cleaned = text
    .replace(EMAIL, "")
    .replace(URL_IN_TEXT, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return null;
  return cleaned.length > maxLength
    ? `${cleaned.slice(0, maxLength - 1)}…`
    : cleaned;
}
