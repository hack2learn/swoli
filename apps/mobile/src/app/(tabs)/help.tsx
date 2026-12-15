import { Linking, Pressable, Text } from "react-native";
import { localized } from "@swoli/resources";
import { Screen } from "../../lib/ui";
import { useApp } from "../../lib/app";

export default function Help() {
  const { locale, content, colors } = useApp();
  return (
    <Screen title={locale === "es" ? "Ayuda ahora" : "Help now"}>
      {content.emergencyNumbers.map((e) =>
        e.numbers.map((n) => (
          <Pressable
            key={`${e.country}-${n.tel}`}
            accessibilityRole="button"
            onPress={() => Linking.openURL(`tel:${n.tel}`)}
            style={{ backgroundColor: colors.help, borderRadius: 12, padding: 14, minHeight: 44 }}
          >
            <Text style={{ color: "#fff", fontWeight: "700", fontSize: 17 }}>
              {e.country} · {n.display} · {localized(n.label, locale)}
            </Text>
          </Pressable>
        )),
      )}
    </Screen>
  );
}
