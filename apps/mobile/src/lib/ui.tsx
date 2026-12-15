import type { ReactNode } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useApp } from "./app";

export function Screen({ title, children }: { title: string; children?: ReactNode }) {
  const { colors } = useApp();
  return (
    <ScrollView
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={styles.screen}
    >
      <Text accessibilityRole="header" style={[styles.title, { color: colors.navy }]}>
        {title}
      </Text>
      {children}
    </ScrollView>
  );
}

export function Card({ title, body, meta }: { title: string; body?: string; meta?: string }) {
  const { colors } = useApp();
  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
      <Text style={[styles.cardTitle, { color: colors.ink }]}>{title}</Text>
      {meta ? <Text style={{ color: colors.muted }}>{meta}</Text> : null}
      {body ? <Text style={{ color: colors.ink }}>{body}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { padding: 16, gap: 12 },
  title: { fontSize: 28, fontWeight: "700" },
  card: { borderWidth: 1, borderRadius: 12, padding: 14, gap: 4 },
  cardTitle: { fontSize: 17, fontWeight: "700" },
});
