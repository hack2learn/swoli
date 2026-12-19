import { useEffect } from "react";
import {
  Animated,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useApp } from "./app";
import { useDragToClose } from "./drag-sheet";
import { TAB_BAR_SPACE } from "./tab-bar";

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
  const sheet = useDragToClose(onClose);
  useEffect(() => {
    if (open) sheet.show();
  }, [open, sheet]);
  return (
    <Modal
      visible={open}
      transparent
      animationType="fade"
      onRequestClose={() => sheet.dismiss()}
    >
      <Pressable
        style={styles.backdrop}
        accessibilityLabel={t.close}
        onPress={() => sheet.dismiss()}
      />
      <View style={styles.bottom} pointerEvents="box-none">
        <Animated.View
          accessibilityViewIsModal
          style={[styles.sheet, { backgroundColor: colors.card }, sheet.style]}
        >
          <View {...sheet.handlers} style={styles.grab}>
            <View style={[styles.handle, { backgroundColor: colors.line }]} />
            <Text
              accessibilityRole="header"
              style={[styles.title, { color: colors.navy }]}
            >
              {t.title}
            </Text>
          </View>
          <ScrollView contentContainerStyle={{ gap: 10 }}>
            {t.items.map((item) => (
              <Text key={item} style={[styles.item, { color: colors.ink }]}>
                • {item}
              </Text>
            ))}
            <Pressable
              accessibilityRole="link"
              onPress={() =>
                Linking.openURL(
                  `https://beta.soberwayoflife.org/${locale}/about`,
                )
              }
            >
              <Text style={[styles.link, { color: colors.blue }]}>
                {t.more}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => sheet.dismiss()}
              style={[styles.close, { backgroundColor: colors.green }]}
            >
              <Text style={{ color: colors["on-fill"], fontWeight: "700" }}>
                {t.close}
              </Text>
            </Pressable>
          </ScrollView>
          <View style={{ height: TAB_BAR_SPACE - 20 }} />
        </Animated.View>
      </View>
    </Modal>
  );
}

export function privacyLabel(locale: string) {
  return locale === "es" ? "Privacidad" : "Privacy";
}

const styles = StyleSheet.create({
  backdrop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.35)",
  },
  bottom: { flex: 1, justifyContent: "flex-end" },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    maxHeight: "85%",
    flexShrink: 1,
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 12,
  },
  grab: { paddingTop: 10, paddingBottom: 12, alignItems: "center", gap: 10 },
  handle: { width: 40, height: 5, borderRadius: 3 },
  title: { fontSize: 20, fontWeight: "800" },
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
