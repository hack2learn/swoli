import { Linking, Pressable, StyleSheet, Text } from "react-native";
import { useApp } from "./app";
import { BottomSheet } from "./bottom-sheet";

const TEXT = {
  en: {
    title: "Your privacy",
    close: "Close",
    more: "Read more on soberwayoflife.org",
    items: [
      "No accounts, no advertising, and no trackers or analytics.",
      "Your searches are never logged or stored.",
      "Location is used only when you tap Near me. It is rounded to about 1 km and never stored.",
      "Your topic, country and language stay on this device.",
      "The app only contacts us to search meetings and to refresh its content.",
    ],
  },
  es: {
    title: "Tu privacidad",
    close: "Cerrar",
    more: "Más información en soberwayoflife.org",
    items: [
      "Sin cuentas, sin publicidad y sin rastreadores ni analíticas.",
      "Tus búsquedas nunca se registran ni se guardan.",
      "La ubicación solo se usa cuando tocas Cerca de mí. Se redondea a unos 1 km y nunca se guarda.",
      "Tu tema, país e idioma se quedan en este dispositivo.",
      "La app solo se conecta con nosotros para buscar reuniones y actualizar su contenido.",
    ],
  },
} as const;

export function PrivacySheet({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { locale, colors } = useApp();
  const t = locale === "es" ? TEXT.es : TEXT.en;
  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={t.title}
      closeLabel={t.close}
    >
      {(dismiss) => (
        <>
          {t.items.map((item) => (
            <Text key={item} style={[styles.item, { color: colors.ink }]}>
              • {item}
            </Text>
          ))}
          <Pressable
            accessibilityRole="link"
            onPress={() =>
              Linking.openURL(`https://beta.soberwayoflife.org/${locale}/about`)
            }
          >
            <Text style={[styles.link, { color: colors.blue }]}>{t.more}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={dismiss}
            style={[styles.close, { backgroundColor: colors.green }]}
          >
            <Text style={{ color: colors["on-fill"], fontWeight: "700" }}>
              {t.close}
            </Text>
          </Pressable>
        </>
      )}
    </BottomSheet>
  );
}

export function privacyLabel(locale: string) {
  return locale === "es" ? "Privacidad" : "Privacy";
}

const styles = StyleSheet.create({
  item: { fontSize: 16, lineHeight: 22 },
  link: { fontSize: 16, fontWeight: "600", paddingVertical: 10 },
  close: {
    borderRadius: 12,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
});
