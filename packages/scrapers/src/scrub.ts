/** Control characters (including NUL, which Postgres cannot store) never belong in meeting text. */
export function stripControl(value: string): string {
  // eslint-disable-next-line no-control-regex -- matching control characters is the point
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
}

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
  const cleaned = stripControl(text)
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

/**
 * A dial-in number, or null if the text is not one. Some sources put instructions ("Zoom ID 919 108 6501,
 * password 1234") in the phone field, which must not become a phone link.
 */
export function cleanPhone(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  if (!trimmed || /[a-z]/i.test(trimmed)) return null;
  const digits = trimmed.replace(/\D/g, "");
  return digits.length >= 6 && digits.length <= 20
    ? trimmed.slice(0, 60)
    : null;
}
