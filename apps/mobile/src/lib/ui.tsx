import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "./app";
import { TAB_BAR_SPACE } from "./tab-bar";
import { Backdrop, Glass, useAccessibility } from "./glass";

const OverlayCtx = createContext<((node: ReactNode) => void) | null>(null);

/** Renders its children above the screen but below the floating tab bar (used for filter sheets). */
export function Overlay({ children }: { children?: ReactNode }) {
  const set = useContext(OverlayCtx);
  useEffect(() => {
    set?.(children);
  });
  useEffect(() => () => set?.(null), [set]);
  return null;
}

export function Screen({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  const { colors } = useApp();
  const [overlay, setOverlay] = useState<ReactNode>(null);
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Backdrop />
      <ScrollView
        accessibilityLabel={title}
        contentContainerStyle={[
          styles.screen,
          { paddingTop: insets.top + 12, paddingBottom: TAB_BAR_SPACE },
        ]}
      >
        <OverlayCtx.Provider value={setOverlay}>{children}</OverlayCtx.Provider>
      </ScrollView>
      {overlay}
    </View>
  );
}

export function Card({
  title,
  body,
  meta,
  onPress,
  trailing,
  children,
}: {
  title: string;
  body?: string;
  meta?: string;
  onPress?: () => void;
  trailing?: ReactNode;
  children?: ReactNode;
}) {
  const { colors, dark } = useApp();
  const { solid } = useAccessibility();
  const inner = (
    <>
      <View style={styles.cardHead}>
        <Text style={[styles.cardTitle, { color: colors.ink }]}>{title}</Text>
        <View style={styles.cardEnd}>
          {trailing}
          {onPress ? (
            <Text style={{ color: colors.muted, fontSize: 20 }}>›</Text>
          ) : null}
        </View>
      </View>
      {meta ? <Text style={{ color: colors.muted }}>{meta}</Text> : null}
      {body ? <Text style={{ color: colors.ink }}>{body}</Text> : null}
      {children}
    </>
  );
  return (
    <Glass dark={dark} solid={solid} onPress={onPress} label={title}>
      {inner}
    </Glass>
  );
}

const styles = StyleSheet.create({
  screen: { padding: 16, gap: 12 },
  cardTitle: { fontSize: 17, fontWeight: "700", flexShrink: 1 },
  cardEnd: { flexDirection: "row", alignItems: "center", gap: 10 },
  cardHead: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
});
