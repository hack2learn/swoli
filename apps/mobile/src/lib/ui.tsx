import { createContext, useContext, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "./app";
import { TAB_BAR_SPACE, useTabBarInset } from "./tab-bar";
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
  toTop = false,
}: {
  title: string;
  children?: ReactNode;
  /** Show a "back to top" button once the visitor has scrolled a screen down. */
  toTop?: boolean;
}) {
  const { colors, messages } = useApp();
  const { reduceMotion } = useAccessibility();
  const { height } = useWindowDimensions();
  const barInset = useTabBarInset();
  const scroll = useRef<ScrollViewInstance>(null);
  const [showTop, setShowTop] = useState(false);
  const [overlay, setOverlay] = useState<ReactNode>(null);
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Backdrop />
      <ScrollView
        ref={scroll}
        accessibilityLabel={title}
        scrollEventThrottle={100}
        onScroll={
          toTop
            ? (e) => setShowTop(e.nativeEvent.contentOffset.y > height)
            : undefined
        }
        contentContainerStyle={[
          styles.screen,
          { paddingTop: insets.top + 12, paddingBottom: TAB_BAR_SPACE },
        ]}
      >
        <OverlayCtx.Provider value={setOverlay}>{children}</OverlayCtx.Provider>
      </ScrollView>
      {showTop && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={messages.nav.backToTop}
          hitSlop={8}
          onPress={() =>
            scroll.current?.scrollTo({ y: 0, animated: !reduceMotion })
          }
          style={[
            styles.toTop,
            {
              bottom: barInset + 12,
              backgroundColor: colors.card,
              borderColor: colors.line,
            },
          ]}
        >
          <Ionicons name="arrow-up" size={22} color={colors.navy} />
        </Pressable>
      )}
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
  hasControls,
  children,
}: {
  title: string;
  body?: string;
  meta?: string;
  onPress?: () => void;
  trailing?: ReactNode;
  /** The card holds links of its own, so screen readers must reach inside it. */
  hasControls?: boolean;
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
    <Glass
      dark={dark}
      solid={solid}
      onPress={onPress}
      label={title}
      grouped={!hasControls}
    >
      {inner}
    </Glass>
  );
}

const styles = StyleSheet.create({
  screen: { padding: 16, gap: 12 },
  cardTitle: { fontSize: 17, fontWeight: "700", flexShrink: 1 },
  cardEnd: { flexDirection: "row", alignItems: "center", gap: 10 },
  cardHead: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
  toTop: {
    position: "absolute",
    left: 16,
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#0d2f6b",
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
});
