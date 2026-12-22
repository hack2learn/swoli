import { useState } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { localIsoDate } from "@swoli/i18n/sober";
import { useApp } from "./app";

const T = {
  en: {
    label: "Sober date",
    unset: "Not set",
    done: "Done",
    remove: "Remove date",
  },
  es: {
    label: "Fecha de sobriedad",
    unset: "Sin fecha",
    done: "Listo",
    remove: "Quitar fecha",
  },
};

// Local noon, so no time zone or daylight saving change can move the day.
const toDate = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y!, m! - 1, d!, 12);
};

export function SoberDateField({
  value,
  onChange,
  disabled,
}: {
  value: string | null;
  onChange: (date: string | null) => void;
  disabled?: boolean;
}) {
  const { locale, colors, dark } = useApp();
  const t = T[locale === "es" ? "es" : "en"];
  // The date shown in the open picker; null while it is closed.
  const [draft, setDraft] = useState<Date | null>(null);
  const ios = Platform.OS === "ios";

  const link = (label: string, onPress: () => void) => (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={{ minHeight: 48, justifyContent: "center", alignItems: "center" }}
    >
      <Text style={{ color: colors.blue, fontWeight: "700", fontSize: 16 }}>
        {label}
      </Text>
    </Pressable>
  );

  return (
    <View>
      <Pressable
        accessibilityRole="button"
        disabled={disabled}
        onPress={() => setDraft(value ? toDate(value) : new Date())}
        style={{
          borderWidth: 1,
          borderRadius: 12,
          borderColor: dark ? "rgba(255,255,255,0.3)" : "rgba(13,47,107,0.3)",
          paddingHorizontal: 14,
          paddingVertical: 12,
          minHeight: 48,
          flexDirection: "row",
          flexWrap: "wrap",
          justifyContent: "space-between",
          gap: 8,
        }}
      >
        <Text style={{ color: colors.ink, fontSize: 16 }}>{t.label}</Text>
        <Text style={{ color: colors.muted, fontSize: 16 }}>
          {value
            ? toDate(value).toLocaleDateString(locale, { dateStyle: "long" })
            : t.unset}
        </Text>
      </Pressable>
      {draft && (
        <>
          <DateTimePicker
            mode="date"
            display={ios ? "spinner" : "default"}
            locale={locale}
            themeVariant={dark ? "dark" : "light"}
            value={draft}
            minimumDate={new Date(1900, 0, 1)}
            maximumDate={new Date()}
            onValueChange={(_, date) => {
              // iOS reports every scroll and saves on Done; Android is a one-shot dialog.
              if (ios) return setDraft(date);
              setDraft(null);
              onChange(localIsoDate(date));
            }}
            onDismiss={() => setDraft(null)}
          />
          {ios &&
            link(t.done, () => {
              setDraft(null);
              onChange(localIsoDate(draft));
            })}
        </>
      )}
      {value && link(t.remove, () => onChange(null))}
    </View>
  );
}
