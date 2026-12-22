import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Screen } from "../../lib/ui";
import { Glass, useAccessibility } from "../../lib/glass";
import { useApp } from "../../lib/app";
import { soberCheer, soberText } from "@swoli/i18n/sober";
import { useAccount, useSoberDays } from "../../lib/account";
import { SoberDateField } from "../../lib/sober-date";

const T = {
  en: {
    title: "Account",
    intro:
      "Optional. Sign in to save meetings; they show first in your list. No email needed.",
    user: "Username",
    pass: "Password (10+ characters)",
    in: "Sign in",
    up: "Create account",
    toUp: "New here? Create an account",
    toIn: "Have an account? Sign in",
    out: "Sign out",
    back: "Back",
    as: "Signed in as",
    codes:
      "Save these recovery codes. They are the only way to get back in if you forget your password, and are shown once:",
    done: "I saved them",
    errors: {
      username: "Use 3–30 letters, numbers, dots, dashes or underscores.",
      password: "Password must be at least 10 characters.",
      taken: "That username is taken.",
      soberDate: "Choose a real date that is not in the future.",
      credentials: "Wrong username or password.",
      tooMany: "Too many tries. Wait a few minutes.",
      captcha: "Couldn't confirm you're not a bot. Try again.",
      generic: "Something went wrong. Try again.",
    } as Record<string, string>,
  },
  es: {
    title: "Cuenta",
    intro:
      "Opcional. Inicia sesión para guardar reuniones; aparecen primero en tu lista. No necesitas correo.",
    user: "Usuario",
    pass: "Contraseña (10+ caracteres)",
    in: "Iniciar sesión",
    up: "Crear cuenta",
    toUp: "¿Nuevo? Crea una cuenta",
    toIn: "¿Ya tienes cuenta? Inicia sesión",
    out: "Cerrar sesión",
    back: "Volver",
    as: "Sesión iniciada como",
    codes:
      "Guarda estos códigos de recuperación. Son la única forma de volver a entrar si olvidas tu contraseña y se muestran una vez:",
    done: "Los guardé",
    errors: {
      username:
        "Usa de 3 a 30 letras, números, puntos, guiones o guiones bajos.",
      password: "La contraseña debe tener al menos 10 caracteres.",
      taken: "Ese usuario ya existe.",
      soberDate: "Elige una fecha real que no sea futura.",
      credentials: "Usuario o contraseña incorrectos.",
      tooMany: "Demasiados intentos. Espera unos minutos.",
      captcha: "No pudimos confirmar que no eres un robot. Inténtalo de nuevo.",
      generic: "Algo salió mal. Inténtalo de nuevo.",
    } as Record<string, string>,
  },
};

export default function Account() {
  const { locale, colors, dark } = useApp();
  const { solid } = useAccessibility();
  const { user, soberDate, setSoberDate, signIn, signUp, signOut } =
    useAccount();
  const days = useSoberDays();
  const t = T[locale === "es" ? "es" : "en"];
  const [mode, setMode] = useState<"in" | "up">("in");
  const [name, setName] = useState("");
  const [pass, setPass] = useState("");
  const [newSoberDate, setNewSoberDate] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [codes, setCodes] = useState<string[] | null>(null);

  const submit = async () => {
    setBusy(true);
    setError("");
    const r: { error?: string; recoveryCodes?: string[] } =
      mode === "in"
        ? await signIn(name.trim(), pass)
        : await signUp(name.trim(), pass, newSoberDate);
    setBusy(false);
    if (r.error) return setError(t.errors[r.error] ?? t.errors.generic);
    setPass("");
    setNewSoberDate(null);
    if (r.recoveryCodes?.length) setCodes(r.recoveryCodes);
  };

  const saveSoberDate = async (date: string | null) => {
    setBusy(true);
    setError("");
    const r = await setSoberDate(date);
    setBusy(false);
    if (r.error) setError(t.errors[r.error] ?? t.errors.generic);
  };

  const alert = error ? (
    <Text
      accessibilityRole="alert"
      style={{ color: dark ? "#ff9aa8" : "#b3001b" }}
    >
      {error}
    </Text>
  ) : null;

  const button = (label: string, onPress: () => void, primary = true) => (
    <Pressable
      accessibilityRole="button"
      disabled={busy}
      onPress={onPress}
      style={({ pressed }) => [
        styles.btn,
        primary
          ? { backgroundColor: dark ? colors["green-text"] : colors.navy }
          : {
              borderWidth: 1.5,
              borderColor: dark ? "rgba(255,255,255,0.45)" : colors.navy,
            },
        { opacity: busy ? 0.5 : pressed ? 0.8 : 1 },
      ]}
    >
      <Text
        style={{
          color: primary
            ? dark
              ? "#0b1322"
              : "#fff"
            : dark
              ? "#fff"
              : colors.navy,
          fontWeight: "700",
          fontSize: 16,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
  const input = {
    color: colors.ink,
    borderColor: dark ? "rgba(255,255,255,0.3)" : "rgba(13,47,107,0.3)",
  };

  return (
    <Screen title={t.title}>
      <Text
        accessibilityRole="header"
        style={{ fontSize: 26, fontWeight: "800", color: colors.navy }}
      >
        {t.title}
      </Text>
      <Glass dark={dark} solid={solid}>
        <View style={{ gap: 12 }}>
          {codes ? (
            <>
              <Text style={{ color: colors.ink }}>{t.codes}</Text>
              <Text
                selectable
                style={{
                  color: colors.ink,
                  fontFamily: "Courier",
                  fontSize: 16,
                  lineHeight: 24,
                }}
              >
                {codes.join("\n")}
              </Text>
              {button(t.done, () => setCodes(null))}
            </>
          ) : user ? (
            <>
              <Text style={{ color: colors.ink, fontSize: 16 }}>
                {t.as} <Text style={{ fontWeight: "800" }}>{user}</Text>
              </Text>
              {days !== null && (
                <Text style={{ color: colors.ink, fontSize: 18 }}>
                  <Text
                    style={{
                      color: colors.navy,
                      fontSize: 40,
                      fontWeight: "800",
                    }}
                  >
                    {days}
                  </Text>
                  {soberText(days, locale).slice(String(days).length)}
                </Text>
              )}
              {days !== null && (
                <Text style={{ color: colors.ink, fontSize: 16 }}>
                  {soberCheer(days, locale)}
                </Text>
              )}
              <SoberDateField
                value={soberDate}
                onChange={saveSoberDate}
                disabled={busy}
              />
              {alert}
              {button(t.out, () => signOut(), false)}
            </>
          ) : (
            <>
              <Text style={{ color: colors.ink }}>{t.intro}</Text>
              <TextInput
                accessibilityLabel={t.user}
                placeholder={t.user}
                placeholderTextColor={colors.muted}
                autoCapitalize="none"
                autoCorrect={false}
                value={name}
                onChangeText={setName}
                style={[styles.input, input]}
              />
              <TextInput
                accessibilityLabel={t.pass}
                placeholder={t.pass}
                placeholderTextColor={colors.muted}
                secureTextEntry
                autoCapitalize="none"
                value={pass}
                onChangeText={setPass}
                style={[styles.input, input]}
              />
              {mode === "up" && (
                <SoberDateField
                  value={newSoberDate}
                  onChange={setNewSoberDate}
                  disabled={busy}
                />
              )}
              {alert}
              {button(mode === "in" ? t.in : t.up, submit)}
              {button(
                mode === "in" ? t.toUp : t.toIn,
                () => {
                  setMode(mode === "in" ? "up" : "in");
                  setNewSoberDate(null);
                  setError("");
                },
                false,
              )}
            </>
          )}
        </View>
      </Glass>
    </Screen>
  );
}

const styles = StyleSheet.create({
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
  },
  btn: {
    borderRadius: 999,
    paddingVertical: 14,
    minHeight: 48,
    alignItems: "center",
  },
});
