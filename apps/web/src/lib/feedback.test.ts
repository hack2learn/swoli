import { describe, expect, it, vi } from "vitest";
import {
  FEEDBACK_SUBJECT,
  submitFeedback,
  type FeedbackMail,
} from "./feedback.ts";

const base = {
  message: "Great site",
  email: "",
  captcha: "x",
  username: null,
  site: "https://example.org",
  locale: "en",
};

const setup = (solved = true) => ({
  captcha: vi.fn(async () => solved),
  send: vi.fn<(mail: FeedbackMail) => Promise<void>>(async () => {}),
});

describe("submitFeedback", () => {
  it("sends the message with the session username and reply address", async () => {
    const options = setup();
    const result = await submitFeedback(
      { ...base, email: "me@example.com", username: "alice" },
      options,
    );
    expect(result).toEqual({ ok: true });
    expect(options.send).toHaveBeenCalledOnce();
    const mail = options.send.mock.calls[0]![0];
    expect(mail.subject).toBe(FEEDBACK_SUBJECT);
    expect(mail.replyTo).toBe("me@example.com");
    expect(mail.text).toContain("Signed in as: alice");
    expect(mail.text).toContain("Reply to (not verified): me@example.com");
    expect(mail.text).toContain("Site: https://example.org");
    expect(mail.text).toContain("Great site");
  });

  it("omits the reply address when none is given", async () => {
    const options = setup();
    await submitFeedback(base, options);
    const mail = options.send.mock.calls[0]![0];
    expect(mail.replyTo).toBeUndefined();
    expect(mail.text).toContain("No reply address given");
    expect(mail.text).toContain("Not signed in");
  });

  it("rejects a reply address that would inject a header", async () => {
    const options = setup();
    const result = await submitFeedback(
      { ...base, email: "a@b.co\r\nBcc: victim@x.org" },
      options,
    );
    expect(result).toEqual({ ok: false, error: "email" });
    expect(options.captcha).not.toHaveBeenCalled();
    expect(options.send).not.toHaveBeenCalled();
  });

  it.each([["   "], [undefined], ["a".repeat(5001)]])(
    "rejects the message %#",
    async (message) => {
      const options = setup();
      const result = await submitFeedback({ ...base, message }, options);
      expect(result).toEqual({ ok: false, error: "message" });
      expect(options.send).not.toHaveBeenCalled();
    },
  );

  it("does not send when the captcha fails", async () => {
    const options = setup(false);
    const result = await submitFeedback(base, options);
    expect(result).toEqual({ ok: false, error: "captcha" });
    expect(options.send).not.toHaveBeenCalled();
  });

  it("strips control and bidi characters and normalizes line breaks", async () => {
    const options = setup();
    await submitFeedback(
      { ...base, message: "hi\u0000\u202Ethere\r\nbye" },
      options,
    );
    expect(options.send.mock.calls[0]![0].text.endsWith("hithere\nbye")).toBe(
      true,
    );
  });
});
