import * as React from "react";
import { useEffect, useRef, useState } from "react";
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
  ScrollView,
} from "react-native";
import { BlurView } from "expo-blur";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router, usePathname } from "expo-router";
import { soberText } from "@swoli/i18n/sober";
import { useApp } from "./app";
import { useSoberDays } from "./account";

type IconName = keyof typeof Ionicons.glyphMap;

export const TABS = {
  index: { en: "Home", es: "Inicio", icon: "home" },
  meetings: { en: "Meetings", es: "Reuniones", icon: "people" },
  activities: { en: "Activities", es: "Actividades", icon: "compass" },
  learn: { en: "Learn", es: "Aprender", icon: "book" },
  account: { en: "Account", es: "Cuenta", icon: "person" },
} as const satisfies Record<string, { en: string; es: string; icon: string }>;

/** Sub-tabs shown in the segmented control above the bar. The first one is the default. */
export const SEGMENTS: Record<
  string,
  readonly { key: string; en: string; es: string }[]
> = {
  learn: [
    { key: "coping", en: "Coping", es: "Afrontar" },
    { key: "therapies", en: "Therapies", es: "Terapias" },
    { key: "helpline", en: "Helplines", es: "Líneas de ayuda" },
    { key: "treatment", en: "Treatment", es: "Tratamiento" },
    { key: "program", en: "Support groups", es: "Grupos de apoyo" },
    { key: "literature", en: "Reading", es: "Lectura" },
    { key: "daily", en: "Daily readings", es: "Lecturas diarias" },
    { key: "tool", en: "Tools", es: "Herramientas" },
    { key: "guide", en: "Guides", es: "Guías" },
    { key: "harm-reduction", en: "Harm reduction", es: "Reducción de daños" },
  ],
  meetings: [
    { key: "search", en: "Search", es: "Buscar" },
    { key: "near", en: "Near me", es: "Cerca" },
    { key: "filters", en: "Filters", es: "Filtros" },
    { key: "events", en: "Events", es: "Eventos" },
  ],
  activities: [
    { key: "cities", en: "Cities", es: "Ciudades" },
    { key: "near", en: "Near me", es: "Cerca" },
    { key: "filters", en: "Filters", es: "Filtros" },
  ],
};

/** Space screens leave at the bottom so the floating bar never covers content. */
let barInset = 0;
const barListeners = new Set<(n: number) => void>();
/** Distance from the screen bottom to the top of the floating tab bar, so sheets can sit right on it. */
export function useTabBarInset(): number {
  const [n, setN] = React.useState(barInset);
  React.useEffect(() => {
    barListeners.add(setN);
    return () => void barListeners.delete(setN);
  }, []);
  return n;
}
export const TAB_BAR_SPACE = 170;

export function useSegment(tab: string): string {
  const { segments } = useApp();
  return segments[tab] ?? SEGMENTS[tab]?.[0]?.key ?? "";
}

interface Props {
  state: { index: number; routes: { key: string; name: string }[] };
  navigateToTab: (routeKey: string) => void;
}

/** A sliding pill behind the selected item, sized from the measured row width. */
function usePill(index: number) {
  const x = useRef(new Animated.Value(0)).current;
  const [width, setWidth] = useState(0);
  useEffect(() => {
    Animated.spring(x, {
      toValue: index * width,
      useNativeDriver: true,
      speed: 18,
      bounciness: 4,
    }).start();
  }, [index, width, x]);
  return { x, width, setWidth };
}

function Segmented({ tab }: { tab: string }) {
  const path = usePathname();
  // Activity filters only apply on a city page.
  const items = (SEGMENTS[tab] ?? []).filter(
    (s) =>
      !(tab === "activities" && s.key === "filters" && path === "/activities"),
  );
  // Remount when the item count changes so the pill is measured afresh.
  return <SegmentedRow key={items.length} tab={tab} items={items} />;
}

function SegmentedRow({
  tab,
  items,
}: {
  tab: string;
  items: readonly { key: string; en: string; es: string }[];
}) {
  const { locale, colors, dark, setSegment } = useApp();
  const path = usePathname();
  const raw = useSegment(tab);
  // "cities_here" (on a city page, not sorted by distance) shows as Cities but still lets a tap on Cities go back.
  // Events is its own screen, so the route (not the stored choice) says when it is selected.
  const current = path.startsWith("/meetings/events")
    ? "events"
    : raw.split("_")[0];
  const found = items.findIndex((s) => s.key === current);
  const index = Math.max(0, found);
  const pill = usePill(index);
  const [rowWidth, setRowWidth] = useState(0);
  const count = Math.max(items.length, 1);
  useEffect(() => {
    if (rowWidth) pill.setWidth(rowWidth / count);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rowWidth, count]);
  if (items.length > 4) {
    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        accessibilityRole="tablist"
        style={[
          styles.segRow,
          dark && { backgroundColor: "#2e4372", borderRadius: 12 },
        ]}
        contentContainerStyle={{ gap: 4, paddingHorizontal: 2 }}
      >
        {items.map((s) => {
          const on = s.key === current;
          return (
            <Pressable
              key={s.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              onPress={() => {
                setSegment(tab, s.key);
                if (tab === "learn" && path !== "/learn")
                  router.navigate("/learn");
              }}
              style={[
                styles.segScrollItem,
                on && {
                  backgroundColor: dark
                    ? "rgba(255,255,255,0.3)"
                    : "rgba(26,77,165,0.15)",
                },
              ]}
            >
              <Text
                style={{
                  color: dark
                    ? on
                      ? "#ffffff"
                      : "#d3dcef"
                    : on
                      ? colors.ink
                      : colors.muted,
                  fontWeight: on ? "700" : "500",
                  fontSize: 15,
                }}
              >
                {locale === "es" ? s.es : s.en}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    );
  }
  return (
    <View
      accessibilityRole="tablist"
      style={[
        styles.segRow,
        dark && { backgroundColor: "#2e4372", borderRadius: 12 },
      ]}
      onLayout={(e) => setRowWidth(e.nativeEvent.layout.width)}
    >
      {pill.width > 0 && found >= 0 && (
        <Animated.View
          style={[
            styles.segPill,
            {
              width: pill.width,
              backgroundColor: dark
                ? "rgba(255,255,255,0.3)"
                : "rgba(26,77,165,0.15)",
              transform: [{ translateX: pill.x }],
            },
          ]}
        />
      )}
      {items.map((s) => {
        const on = s.key === current;
        return (
          <Pressable
            key={s.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => {
              if (tab === "meetings" && s.key === "events") {
                router.navigate("/meetings/events");
                return;
              }
              setSegment(tab, s.key);
              if (tab === "learn" && path !== "/learn")
                router.navigate("/learn");
              // Back from a meeting or the events screens to the search itself.
              if (tab === "meetings" && path !== "/meetings")
                router.dismissTo("/meetings");
            }}
            style={styles.segItem}
          >
            <Text
              style={{
                color: dark
                  ? on
                    ? "#ffffff"
                    : "#d3dcef"
                  : on
                    ? colors.ink
                    : colors.muted,
                fontWeight: on ? "700" : "500",
                fontSize: 15,
              }}
            >
              {locale === "es" ? s.es : s.en}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function TabBar({ state, navigateToTab }: Props) {
  const { locale, colors, dark } = useApp();
  const insets = useSafeAreaInsets();
  const days = useSoberDays();
  const routes = state.routes.filter((r) => r.name in TABS);
  const current = state.routes[state.index]?.name ?? "index";
  const index = Math.max(
    0,
    routes.findIndex((r) => r.name === current),
  );
  const pill = usePill(index);
  const ink = dark ? "#ffffff" : "#000000";

  return (
    <>
      <BlurView
        pointerEvents="none"
        intensity={30}
        tint={dark ? "dark" : "light"}
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: Math.max(insets.bottom - 16, 8) + 16,
        }}
      />
      <View
        pointerEvents="box-none"
        style={[styles.wrap, { bottom: Math.max(insets.bottom - 16, 8) }]}
        onLayout={(e) => {
          barInset = Math.round(
            e.nativeEvent.layout.height + Math.max(insets.bottom - 16, 8),
          );
          barListeners.forEach((f) => f(barInset));
        }}
      >
        <BlurView
          intensity={40}
          tint={dark ? "dark" : "light"}
          style={[
            styles.glass,
            SEGMENTS[current] && { paddingTop: 12, paddingBottom: 10, gap: 10 },
            {
              backgroundColor: dark ? "#1c2a4a" : "#ffffff",
              borderColor: dark
                ? "rgba(255,255,255,0.14)"
                : "rgba(13,47,107,0.12)",
            },
          ]}
        >
          {SEGMENTS[current] && <Segmented key={current} tab={current} />}
          <View
            style={[
              styles.inner,
              {
                backgroundColor: dark ? "#0e1730" : "#e8eefb",
                borderColor: dark ? "rgba(0,0,0,0.5)" : "rgba(13,47,107,0.12)",
                borderTopColor: dark
                  ? "rgba(0,0,0,0.7)"
                  : "rgba(13,47,107,0.12)",
                borderBottomColor: dark
                  ? "rgba(255,255,255,0.12)"
                  : "rgba(13,47,107,0.12)",
              },
            ]}
            onLayout={(e) =>
              pill.setWidth((e.nativeEvent.layout.width - 8) / routes.length)
            }
          >
            {pill.width > 0 && (
              <Animated.View
                style={[
                  styles.navPill,
                  {
                    width: pill.width,
                    backgroundColor: dark
                      ? "rgba(255,255,255,0.16)"
                      : "rgba(26,77,165,0.15)",
                    transform: [{ translateX: pill.x }],
                  },
                ]}
              />
            )}
            {routes.map((route) => {
              const tab = TABS[route.name as keyof typeof TABS];
              const on = route.name === current;
              const label = locale === "es" ? tab.es : tab.en;
              const badge = route.name === "account" ? days : null;
              return (
                <Pressable
                  key={route.key}
                  accessibilityRole="tab"
                  accessibilityLabel={
                    badge === null
                      ? label
                      : `${label}, ${soberText(badge, locale)}`
                  }
                  accessibilityState={{ selected: on }}
                  onPress={() =>
                    on
                      ? router.navigate(
                          `/${route.name === "index" ? "" : route.name}`,
                        )
                      : navigateToTab(route.key)
                  }
                  style={({ pressed }) => [
                    styles.navItem,
                    pressed && { opacity: 0.6 },
                  ]}
                >
                  <View>
                    <Ionicons
                      name={(on ? tab.icon : `${tab.icon}-outline`) as IconName}
                      size={22}
                      color={on ? (dark ? "#ffffff" : colors.navy) : ink}
                    />
                    {badge !== null && (
                      <View
                        style={[
                          styles.badge,
                          { backgroundColor: colors["badge-bg"] },
                        ]}
                      >
                        <Text
                          numberOfLines={1}
                          allowFontScaling={false}
                          style={[
                            styles.badgeText,
                            { color: colors["badge-text"] },
                          ]}
                        >
                          {badge}
                        </Text>
                      </View>
                    )}
                  </View>
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.75}
                    style={[
                      styles.navLabel,
                      { color: ink, opacity: on ? 1 : 0.75 },
                    ]}
                  >
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </BlurView>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  segScrollItem: {
    paddingHorizontal: 16,
    justifyContent: "center",
    borderRadius: 999,
    minHeight: 40,
  },
  wrap: { position: "absolute", left: 12, right: 12 },
  glass: {
    borderRadius: 30,
    borderWidth: 1,
    padding: 6,
    gap: 6,
    overflow: "hidden",
  },
  segRow: { flexDirection: "row", height: 40 },
  segPill: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    borderRadius: 20,
  },
  segItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 40,
  },
  inner: {
    flexDirection: "row",
    borderRadius: 24,
    borderWidth: 1,
    padding: 4,
    shadowColor: "#0d2f6b",
    shadowOpacity: 0.12,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  navPill: {
    position: "absolute",
    top: 4,
    bottom: 4,
    left: 4,
    borderRadius: 20,
  },
  navItem: {
    flex: 1,
    paddingHorizontal: 2,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    minHeight: 56,
  },
  badge: {
    position: "absolute",
    top: -4,
    left: 14,
    minWidth: 18,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 4,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: { fontSize: 10, fontWeight: "700" },
  navLabel: { fontSize: 11, fontWeight: "600" },
});
