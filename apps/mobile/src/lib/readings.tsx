import { useEffect, useState } from "react";
import {
  AppState,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  PASSAGE_SOURCE,
  findResources,
  localized,
  passageForDay,
} from "@swoli/resources";
import { useApp } from "./app";
import { API_ORIGIN } from "./origin";

function today(): string {
  return new Date().toDateString();
}

/** Re-renders when the app returns to the foreground on a new day. */
function useDay(): string {
  const [day, setDay] = useState(today);
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") setDay(today());
    });
    return () => sub.remove();
  }, []);
  return day;
}

export function TodayReadings() {
  const { messages: m, locale, colors, topic } = useApp();
  useDay();
  const passage = passageForDay();
  const others = findResources({
    type: "daily",
    topic: (topic ?? undefined) as Parameters<
      typeof findResources
    >[0] extends infer F
      ? F extends { topic?: infer T }
        ? T
        : never
      : never,
  })
    // Listed with the other resources only, not on the front screen.
    .filter((r) => r.id !== "daily-emmet-fox")
    .sort((a, b) => (a.order ?? 100) - (b.order ?? 100));
  const open = (url: string) => Linking.openURL(url);

  return (
    <View style={styles.section}>
      <Text
        accessibilityRole="header"
        style={[styles.h2, { color: colors.navy }]}
      >
        {m.library.readingsHeading}
      </Text>
      <View
        style={[
          styles.card,
          { backgroundColor: colors.card, borderColor: colors.line },
        ]}
      >
        <Text style={[styles.quote, { color: colors.ink }]}>
          {localized(passage.text, locale)}
        </Text>
        <Text style={{ color: colors.muted }}>
          {m.library.passageFrom(localized(passage.section, locale))}
        </Text>
        <Text style={{ color: colors.muted, fontSize: 14 }}>
          {localized(PASSAGE_SOURCE.credit, locale)}
        </Text>
        <View style={styles.links}>
          <Pressable
            accessibilityRole="link"
            onPress={() => open(PASSAGE_SOURCE.bookUrl)}
            hitSlop={8}
          >
            <Text style={[styles.link, { color: colors.blue }]}>
              {m.library.readBook}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="link"
            onPress={() => open(localized(PASSAGE_SOURCE.licenceUrl, locale))}
            hitSlop={8}
          >
            <Text style={[styles.link, { color: colors.blue }]}>
              {PASSAGE_SOURCE.licenceName}
            </Text>
          </Pressable>
        </View>
      </View>
      <GeneralReadingCard />

      {others.length > 0 && (
        <>
          <Text
            accessibilityRole="header"
            style={[styles.h3, { color: colors.navy }]}
          >
            {m.library.moreReadings}
          </Text>
          <Text style={{ color: colors.muted }}>
            {m.library.moreReadingsText}
          </Text>
          {others.map((r) => (
            <Pressable
              key={r.id}
              accessibilityRole="link"
              onPress={() => open(r.url)}
              style={({ pressed }) => [
                styles.card,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.line,
                  opacity: pressed ? 0.7 : 1,
                },
              ]}
            >
              <Text style={[styles.name, { color: colors.ink }]}>{r.name}</Text>
              <Text style={{ color: colors.muted }}>{r.organization}</Text>
              <Text style={{ color: colors.ink }}>
                {localized(r.summary, locale)}
              </Text>
              <Text style={[styles.link, { color: colors.blue }]}>
                {m.library.readNow} →
              </Text>
            </Pressable>
          ))}
        </>
      )}
    </View>
  );
}

type GeneralReading = { quote: string; reflection: string };

/** The General reading for today, shared by Today and Learn > Daily readings. */
export function GeneralReadingCard() {
  const { messages: m, colors } = useApp();
  const day = useDay();
  const [general, setGeneral] = useState<GeneralReading | null>(null);
  useEffect(() => {
    let live = true;
    fetch(`${API_ORIGIN}/api/v1/readings/daily`)
      .then((r) => (r.ok ? r.json() : null))
      .then((body: { reading?: GeneralReading | null } | null) => {
        if (live) setGeneral(body?.reading ?? null);
      })
      // Offline: the card is left out.
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [day]);
  if (!general) return null;
  return (
    <>
      <Text
        accessibilityRole="header"
        style={[styles.h3, { color: colors.navy }]}
      >
        {m.library.generalReadingHeading}
      </Text>
      <View
        style={[
          styles.card,
          { backgroundColor: colors.card, borderColor: colors.line },
        ]}
      >
        <Text style={[styles.quote, { color: colors.ink }]}>
          {general.quote}
        </Text>
        <Text style={{ color: colors.ink }}>{general.reflection}</Text>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  section: { gap: 10, marginTop: 8 },
  h2: { fontSize: 22, fontWeight: "800" },
  h3: { fontSize: 18, fontWeight: "700", marginTop: 6 },
  card: { borderWidth: 1, borderRadius: 12, padding: 16, gap: 6 },
  quote: { fontSize: 17, lineHeight: 25, fontStyle: "italic" },
  links: { flexDirection: "row", gap: 16, marginTop: 4 },
  link: { fontWeight: "700", paddingVertical: 4 },
  name: { fontSize: 17, fontWeight: "700" },
});
