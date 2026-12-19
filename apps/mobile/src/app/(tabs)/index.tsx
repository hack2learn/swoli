import { useEffect, useRef, useState } from "react";
import {
  Animated,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { router, type Href } from "expo-router";
import { Accelerometer } from "expo-sensors";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "../../lib/app";
import { TAB_BAR_SPACE } from "../../lib/tab-bar";
import { TodayReadings } from "../../lib/readings";
import { TopicBanner } from "../../lib/topic-picker";
import { PrivacySheet, privacyLabel } from "../../lib/privacy-sheet";
import { FeedbackSheet } from "../../lib/feedback-sheet";
import { Backdrop, Glass, useAccessibility } from "../../lib/glass";

type Key = "meetings" | "resources" | "activities";
const HREF: Record<Key, Href> = {
  meetings: "/meetings",
  resources: "/learn",
  activities: "/activities",
};

/** Subtle tilt that follows the phone, off when Reduce Motion is on. */
function useTilt(enabled: boolean) {
  const x = useRef(new Animated.Value(0)).current;
  const y = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!enabled) {
      x.setValue(0);
      y.setValue(0);
      return;
    }
    Accelerometer.setUpdateInterval(60);
    const sub = Accelerometer.addListener((d) => {
      const clamp = (v: number) => Math.max(-1, Math.min(1, v));
      Animated.spring(x, {
        toValue: clamp(d.x),
        useNativeDriver: true,
        speed: 4,
      }).start();
      Animated.spring(y, {
        toValue: clamp(d.y + 0.5),
        useNativeDriver: true,
        speed: 4,
      }).start();
    });
    return () => sub.remove();
  }, [enabled, x, y]);
  return {
    transform: [
      { perspective: 800 },
      {
        rotateY: x.interpolate({
          inputRange: [-1, 1],
          outputRange: ["-6deg", "6deg"],
        }),
      },
      {
        rotateX: y.interpolate({
          inputRange: [-1, 1],
          outputRange: ["5deg", "-5deg"],
        }),
      },
    ],
  };
}

export default function Home() {
  const { messages, colors, dark, locale } = useApp();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { reduceMotion, solid } = useAccessibility();
  const tilt = useTilt(!reduceMotion);
  const [sheet, setSheet] = useState<"privacy" | "feedback" | null>(null);
  const tablet = Math.min(width, height) >= 600;
  const landscape = width > height;
  const ink = dark ? "#ffffff" : "#0d2f6b";
  const sub = dark ? "#e3e9f5" : "#1c2a44";
  const emboss = {
    textShadowColor: dark ? "rgba(0,0,0,0.6)" : "rgba(255,255,255,0.9)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  };
  const pill = [
    styles.pill,
    {
      borderColor: dark ? "rgba(255,255,255,0.3)" : "rgba(13,47,107,0.2)",
      backgroundColor: dark ? "rgba(13,27,52,0.7)" : "rgba(255,255,255,0.8)",
    },
  ];

  const card = (key: Key, big = false) => (
    <Glass
      key={key}
      dark={dark}
      solid={solid}
      onPress={() => router.navigate(HREF[key])}
      label={messages.sections[key].card}
      style={big ? undefined : styles.half}
    >
      <Text
        style={[
          big ? styles.bigTitle : styles.cardTitle,
          { color: ink },
          emboss,
        ]}
      >
        {messages.sections[key].card} ›
      </Text>
      <Text style={{ color: sub, fontSize: 15 }}>
        {messages.sections[key].cardText}
      </Text>
    </Glass>
  );

  const plate = (
    <Animated.View style={[tilt, styles.plateWrap]}>
      <Glass dark={dark} solid={solid} style={styles.plate}>
        <View style={styles.plateRow}>
          <Image
            accessible={false}
            source={
              dark
                ? // eslint-disable-next-line @typescript-eslint/no-require-imports
                  require("../../../assets/logo-dark.webp")
                : // eslint-disable-next-line @typescript-eslint/no-require-imports
                  require("../../../assets/logo.webp")
            }
            style={styles.logo}
            resizeMode="contain"
          />
          <View style={{ flex: 1 }}>
            <Text
              accessibilityRole="header"
              style={[styles.h1, { color: ink }, emboss]}
            >
              Sober Way{" "}
              <Text
                style={[
                  styles.em,
                  { color: dark ? "#7fd99a" : colors["green-text"] },
                ]}
              >
                of
              </Text>{" "}
              Life
            </Text>
            <Text style={[styles.tagline, { color: sub }]}>
              {messages.home.tagline}
            </Text>
          </View>
        </View>
      </Glass>
    </Animated.View>
  );

  const cards = (
    <View style={styles.cards}>
      <TopicBanner />
      {card("meetings", true)}
      <View style={styles.row}>
        {card("activities")}
        {card("resources")}
      </View>
      <Glass dark={dark} solid={solid}>
        <TodayReadings />
      </Glass>
      <View style={styles.pills}>
        <Pressable
          accessibilityRole="button"
          onPress={() => setSheet("privacy")}
          style={pill}
        >
          <Text style={{ color: ink, fontWeight: "700" }}>
            🔒 {privacyLabel(locale)}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => setSheet("feedback")}
          style={pill}
        >
          <Text style={{ color: ink, fontWeight: "700" }}>
            💬 {messages.footer.feedbackLink}
          </Text>
        </Pressable>
      </View>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: dark ? "#0b1322" : "#eef0f2" }}>
      <Backdrop />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 16, paddingBottom: TAB_BAR_SPACE },
          tablet && landscape && styles.split,
        ]}
      >
        <View style={tablet && landscape ? styles.left : undefined}>
          {plate}
        </View>
        <View style={tablet && landscape ? styles.right : undefined}>
          {cards}
        </View>
      </ScrollView>
      <PrivacySheet open={sheet === "privacy"} onClose={() => setSheet(null)} />
      <FeedbackSheet
        open={sheet === "feedback"}
        onClose={() => setSheet(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 16, gap: 16 },
  split: { flexDirection: "row", alignItems: "flex-start" },
  left: { flex: 1 },
  right: { flex: 1.2 },
  plateWrap: {
    marginBottom: 4,
    shadowColor: "#000",
    shadowOpacity: 0.3,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
  },
  plate: {
    shadowColor: "#000",
    shadowOpacity: 0.3,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
  },
  plateRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  logo: { width: 72, height: 56 },
  h1: { fontSize: 30, fontWeight: "800" },
  em: { fontStyle: "italic", fontWeight: "700" },
  tagline: { fontSize: 15, marginTop: 2 },
  cards: { gap: 12 },
  row: { flexDirection: "row", gap: 12 },
  half: { flex: 1 },
  glass: {
    borderWidth: 1,
    borderRadius: 20,
    overflow: "hidden",
    minHeight: 44,
  },
  glassInner: { padding: 16, gap: 4 },
  shine: { position: "absolute", top: 0, left: 16, right: 16, height: 1 },
  accent: {
    position: "absolute",
    left: 0,
    top: 16,
    bottom: 16,
    width: 4,
    borderRadius: 2,
  },
  bigTitle: { fontSize: 22, fontWeight: "800" },
  cardTitle: { fontSize: 18, fontWeight: "700" },
  pills: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 10,
  },
  pill: {
    alignSelf: "center",
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 18,
    minHeight: 44,
    justifyContent: "center",
  },
});
