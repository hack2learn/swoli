import type { ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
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

export function Card({
  title,
  body,
  meta,
  onPress,
  children,
}: {
  title: string;
  body?: string;
  meta?: string;
  onPress?: () => void;
  children?: ReactNode;
}) {
  const { colors } = useApp();
  const inner = (
    <>
      <View style={styles.cardHead}>
        <Text style={[styles.cardTitle, { color: colors.ink }]}>{title}</Text>
        {onPress ? <Text style={{ color: colors.muted, fontSize: 20 }}>›</Text> : null}
      </View>
      {meta ? <Text style={{ color: colors.muted }}>{meta}</Text> : null}
      {body ? <Text style={{ color: colors.ink }}>{body}</Text> : null}
      {children}
    </>
  );
  const style = [styles.card, { backgroundColor: colors.card, borderColor: colors.line }];
  if (!onPress) return <View style={style}>{inner}</View>;
  return (
    <Pressable
      accessibilityRole="link"
      onPress={onPress}
      style={({ pressed }) => [style, pressed && { opacity: 0.7 }]}
    >
      {inner}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { padding: 16, gap: 12 },
  title: { fontSize: 28, fontWeight: "700" },
  card: { borderWidth: 1, borderRadius: 12, padding: 14, gap: 4 },
  cardTitle: { fontSize: 17, fontWeight: "700", flexShrink: 1 },
  cardHead: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
});
