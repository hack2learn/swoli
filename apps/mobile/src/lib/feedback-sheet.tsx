import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput } from "react-native";
import type { Challenge } from "altcha-lib";
import { call } from "./account";
import { useApp } from "./app";
import { BottomSheet } from "./bottom-sheet";
import { solveCaptcha } from "./captcha";

type FeedbackError = "message" | "email" | "captcha" | "generic";

/** Posts to /api/v1/feedback; the signed-in username reaches the server only through the session token. */
async function sendFeedback(body: {
  message: string;
  email: string;
  locale: string;
}): Promise<FeedbackError | null> {
  try {
    const c = await call("/api/v1/auth/challenge");
    const altcha = c.ok
      ? await solveCaptcha(c.data as unknown as Challenge)
      : null;
    if (!altcha) return "captcha";
    const r = await call("/api/v1/feedback", {
      method: "POST",
      body: JSON.stringify({ ...body, altcha }),
    });
    if (r.ok) return null;
    const e = r.data.error;
    return e === "message" || e === "email" || e === "captcha" ? e : "generic";
  } catch {
    return "generic";
  }
}

export function FeedbackSheet({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { messages, locale, colors, dark } = useApp();
  const f = messages.feedback;
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<FeedbackError | null>(null);

  // An unsent draft survives closing; after a send the fields are already empty.
  const close = () => {
    setStatus("idle");
    setError(null);
    onClose();
  };

  const submit = async () => {
    if (!message.trim()) {
      setError("message");
      return;
    }
    setStatus("sending");
    setError(null);
    const e = await sendFeedback({ message, email, locale });
    if (e === null) {
      setMessage("");
      setEmail("");
      setStatus("sent");
    } else {
      setError(e);
      setStatus("idle");
    }
  };

  const input = {
    color: colors.ink,
    backgroundColor: colors.bg,
    borderColor: dark ? "rgba(255,255,255,0.3)" : "rgba(13,47,107,0.3)",
  };
  const sending = status === "sending";

  return (
    <BottomSheet
      open={open}
      onClose={close}
      title={status === "sent" ? f.sentTitle : f.title}
      closeLabel={f.close}
    >
      {(dismiss) =>
        status === "sent" ? (
          <>
            <Text style={[styles.lead, { color: colors.ink }]}>
              {f.sentLead}
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={dismiss}
              style={[styles.button, { backgroundColor: colors.green }]}
            >
              <Text style={{ color: colors["on-fill"], fontWeight: "700" }}>
                {f.close}
              </Text>
            </Pressable>
          </>
        ) : (
          <>
            <Text style={[styles.lead, { color: colors.ink }]}>{f.lead}</Text>
            <Text style={[styles.label, { color: colors.ink }]}>
              {f.message}
            </Text>
            <TextInput
              accessibilityLabel={f.message}
              multiline
              maxLength={5000}
              textAlignVertical="top"
              value={message}
              onChangeText={setMessage}
              style={[styles.input, input, { minHeight: 140 }]}
            />
            <Text style={[styles.label, { color: colors.ink }]}>{f.email}</Text>
            <TextInput
              accessibilityLabel={f.email}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              maxLength={254}
              value={email}
              onChangeText={setEmail}
              style={[styles.input, input]}
            />
            <Text style={{ color: colors.muted, fontSize: 14 }}>
              {f.emailHint}
            </Text>
            {error && (
              <Text
                accessibilityRole="alert"
                style={{
                  color: dark ? "#ff9aa8" : "#b3001b",
                  fontWeight: "600",
                }}
              >
                {/* The web's captcha text mentions JavaScript, which doesn't apply here. */}
                {error === "captcha" ? f.errors.generic : f.errors[error]}
              </Text>
            )}
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ busy: sending, disabled: sending }}
              disabled={sending}
              onPress={submit}
              style={[
                styles.button,
                { backgroundColor: colors.green, opacity: sending ? 0.6 : 1 },
              ]}
            >
              <Text style={{ color: colors["on-fill"], fontWeight: "700" }}>
                {sending ? f.sending : f.send}
              </Text>
            </Pressable>
            <Text style={{ color: colors.muted, fontSize: 13 }}>
              {f.privacy}
            </Text>
          </>
        )
      }
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  lead: { fontSize: 16, lineHeight: 22 },
  label: { fontWeight: "600" },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
  },
  button: {
    borderRadius: 12,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
});
