import { SESv2Client, SendEmailCommand } from "@aws-sdk/client-sesv2";
import { checkCaptcha } from "./captcha.ts";

export const MAX_MESSAGE = 5000;
export const MAX_EMAIL = 254;
export const FEEDBACK_SUBJECT = "Sober Way of Life feedback";

export type FeedbackError = "message" | "email" | "captcha" | "generic";

export interface FeedbackMail {
  subject: string;
  text: string;
  replyTo?: string;
}

export interface FeedbackInput {
  message: unknown;
  email: unknown;
  captcha: unknown;
  /** From the server session, never from the form. */
  username: string | null;
  /** The site's own origin, e.g. https://staging.soberwayoflife.org. */
  site: string;
  locale: string;
}

export interface FeedbackOptions {
  captcha?: (payload: unknown) => Promise<boolean>;
  send?: (mail: FeedbackMail) => Promise<void>;
}

// Stripping control characters is the point of this pattern.
// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u0008\u000B-\u001F\u007F-\u009F]/g;
// Bidi overrides and isolates can make the text in the email read differently from what was sent.
const BIDI = /[\u202A-\u202E\u2066-\u2069]/g;
// No whitespace (so no CR/LF header injection) and none of the characters that start an address list or comment.
const EMAIL =
  /^[^\s@<>()",;:\\[\]]+@[^\s@<>()",;:\\[\]]+\.[^\s@<>()",;:\\[\]]+$/;

function cleanMessage(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const text = value
    .replace(/\r\n?/g, "\n")
    .replace(CONTROL, "")
    .replace(BIDI, "")
    .trim();
  return text && text.length <= MAX_MESSAGE ? text : null;
}

/** `undefined` when no reply address was given, `null` when it is invalid. */
function cleanEmail(value: unknown): string | null | undefined {
  if (value == null) return undefined;
  if (typeof value !== "string") return null;
  const email = value.trim();
  if (!email) return undefined;
  return email.length <= MAX_EMAIL && EMAIL.test(email) ? email : null;
}

/** Emails the feedback form to the team. The message, address and username are never logged. */
export async function submitFeedback(
  input: FeedbackInput,
  { captcha = checkCaptcha, send = sendMail }: FeedbackOptions = {},
): Promise<{ ok: true } | { ok: false; error: FeedbackError }> {
  // Validate before the captcha, so a typo does not use up a solution.
  const message = cleanMessage(input.message);
  if (message === null) return { ok: false, error: "message" };
  const email = cleanEmail(input.email);
  if (email === null) return { ok: false, error: "email" };
  if (!(await captcha(input.captcha))) return { ok: false, error: "captcha" };

  const text = [
    `Site: ${input.site}`,
    `Language: ${input.locale}`,
    input.username ? `Signed in as: ${input.username}` : "Not signed in",
    email ? `Reply to (not verified): ${email}` : "No reply address given",
    "",
    "-".repeat(40),
    message,
  ].join("\n");
  await send({ subject: FEEDBACK_SUBJECT, text, replyTo: email });
  return { ok: true };
}

let client: SESv2Client | undefined;

async function sendMail(mail: FeedbackMail): Promise<void> {
  const from = process.env.MAIL_FROM;
  const to = process.env.FEEDBACK_TO;
  if (!from || !to) throw new Error("MAIL_FROM or FEEDBACK_TO is not set");
  client ??= new SESv2Client({ region: process.env.AWS_REGION ?? "us-east-1" });
  await client.send(
    new SendEmailCommand({
      FromEmailAddress: from,
      Destination: { ToAddresses: [to] },
      ReplyToAddresses: mail.replyTo ? [mail.replyTo] : undefined,
      Content: {
        Simple: {
          Subject: { Data: mail.subject, Charset: "UTF-8" },
          Body: { Text: { Data: mail.text, Charset: "UTF-8" } },
        },
      },
    }),
  );
}
