import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router, type Href } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "../../lib/app";
import { TAB_BAR_SPACE } from "../../lib/tab-bar";
import { TodayReadings } from "../../lib/readings";
import { TopicBanner } from "../../lib/topic-picker";

const SECTIONS = [
  { key: "meetings", href: "/meetings" },
  { key: "resources", href: "/learn" },
  { key: "activities", href: "/activities" },
] as const satisfies readonly { key: string; href: Href }[];

export default function Home() {
  const { messages, colors, dark } = useApp();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={{ paddingBottom: TAB_BAR_SPACE }}>
      <View style={[styles.heroText, { paddingTop: insets.top + 24 }]}>
        <Image
          accessible={false}
          source={dark ? require("../../../assets/logo-dark.webp") : require("../../../assets/logo.webp")}
          style={styles.logo}
          resizeMode="contain"
        />
        <Text accessibilityRole="header" style={[styles.h1, { color: colors.navy }]}>
          Sober Way <Text style={[styles.em, { color: colors["green-text"] }]}>of</Text> Life
        </Text>
        <Text style={[styles.tagline, { color: colors.ink }]}>{messages.home.tagline}</Text>
      </View>

      <View style={styles.wrap}>
        <TopicBanner />

        {SECTIONS.map((s) => (
          <Pressable
            key={s.key}
            accessibilityRole="link"
            onPress={() => router.navigate(s.href)}
            style={({ pressed }) => [
              styles.card,
              { backgroundColor: colors.card, borderColor: colors.line, opacity: pressed ? 0.7 : 1 },
            ]}
          >
            <Text style={[styles.cardTitle, { color: colors.navy }]}>
              {messages.sections[s.key].card}
            </Text>
            <Text style={{ color: colors.muted }}>{messages.sections[s.key].cardText}</Text>
          </Pressable>
        ))}

        <TodayReadings />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  heroText: { paddingHorizontal: 20, gap: 6 },
  h1: { fontSize: 34, fontWeight: "800" },
  em: { fontStyle: "italic", fontWeight: "700" },
  logo: { width: 96, height: 64 },
  tagline: { fontSize: 17 },
  wrap: { padding: 16, gap: 12 },
  banner: { borderWidth: 1, borderRadius: 12, padding: 12 },
  card: { borderWidth: 1, borderRadius: 12, padding: 16, gap: 4, minHeight: 44 },
  cardTitle: { fontSize: 19, fontWeight: "700" },
});
