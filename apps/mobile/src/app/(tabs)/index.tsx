import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router, type Href } from "expo-router";
import { useApp } from "../../lib/app";
import { TodayReadings } from "../../lib/readings";
import { TopicBanner } from "../../lib/topic-picker";

const SECTIONS = [
  { key: "meetings", href: "/meetings" },
  { key: "resources", href: "/learn" },
  { key: "activities", href: "/activities" },
] as const satisfies readonly { key: string; href: Href }[];

export default function Home() {
  const { messages, colors } = useApp();
  return (
    <ScrollView style={{ backgroundColor: colors.bg }}>
      <View style={styles.hero}>
        <Image
          source={require("../../../assets/hero.webp")}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
          accessibilityLabel={messages.home.heroAlt}
        />
        <View style={styles.heroShade} />
        <View style={styles.heroText}>
          <Text accessibilityRole="header" style={styles.h1}>
            Sober Way <Text style={styles.em}>of</Text> Life
          </Text>
          <Text style={styles.tagline}>{messages.home.tagline}</Text>
        </View>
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
  hero: { height: 260, justifyContent: "flex-end" },
  heroShade: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(13,47,107,0.45)" },
  heroText: { padding: 20, gap: 6 },
  h1: { color: "#fff", fontSize: 34, fontWeight: "800" },
  em: { fontStyle: "italic", fontWeight: "400" },
  tagline: { color: "#fff", fontSize: 17 },
  wrap: { padding: 16, gap: 12 },
  banner: { borderWidth: 1, borderRadius: 12, padding: 12 },
  card: { borderWidth: 1, borderRadius: 12, padding: 16, gap: 4, minHeight: 44 },
  cardTitle: { fontSize: 19, fontWeight: "700" },
});
