import type React from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { router, useLocalSearchParams, useNavigation } from "expo-router";
import {
  ACTIVITY_CATEGORIES,
  BOROUGHS,
  COST_BANDS,
  audienceLabel,
  categoryLabel,
  checkedLabel,
  cityMoneyFormat,
  filterActivities,
  forTopic,
  formatMoney,
  localized,
  orgTypeLabel,
  priceLabel,
  upcomingEvents,
  hasActivityFilters,
  type ActivityFilters,
} from "@swoli/resources";
import { Card, Overlay, Screen } from "../../../lib/ui";
import { useApp } from "../../../lib/app";
import { glassFill, Glass, useAccessibility } from "../../../lib/glass";
import { EventCard, eventPins, openEventPin } from "../../../lib/event-card";
import { call, useAccount } from "../../../lib/account";
import { Vote } from "../../../lib/vote";
import { PinMap } from "../../../lib/pin-map";
import { useDragToClose } from "../../../lib/drag-sheet";
import { useSegment } from "../../../lib/tab-bar";
import { useTabBarInset } from "../../../lib/tab-bar";
import { BlurView } from "expo-blur";
import { CategoryBadge, CategoryChip } from "../../../lib/category-chip";
import {
  currentPosition,
  distanceKm,
  formatDistance,
} from "../../../lib/location";

const EMPTY: ActivityFilters = {
  q: "",
  category: null,
  cost: null,
  borough: null,
  area: null,
  alcohol: false,
};

export default function CityActivities() {
  const { city: slug } = useLocalSearchParams<{ city: string }>();
  const { locale, content, messages, colors, dark, topic, events } = useApp();
  const barInset = useTabBarInset();
  const { solid } = useAccessibility();
  const l = messages.activities;
  const city = content.activityCities.find((c) => c.slug === slug);
  const [filters, setFilters] = useState<ActivityFilters>(EMPTY);
  const { user } = useAccount();
  const [tallies, setTallies] = useState<
    Record<string, { votes: number; myVote: number }>
  >({});
  useEffect(() => {
    if (!slug) return;
    let live = true;
    call(`/api/v1/activities/votes?city=${encodeURIComponent(slug)}`)
      .then((r) => {
        if (live && r.ok) setTallies(r.data.tallies as typeof tallies);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [slug, user]);
  const [sheet, setSheet] = useState(false);
  const [here, setHere] = useState<{ lat: number; lng: number } | null>(null);
  const hereRef = useRef(here);
  hereRef.current = here;
  const [status, setStatus] = useState("");
  const [view, setView] = useState<"list" | "map">("list");
  const [eventsOnly, setEventsOnly] = useState(false);
  const drag = useDragToClose(() => {
    setSheet(false);
    setSegment("activities", hereRef.current ? "near" : "cities_here");
  });
  useEffect(() => {
    if (sheet) drag.show();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sheet]);

  const all = useMemo(
    () => content.activities.filter((a) => a.city === slug),
    [content.activities, slug],
  );
  if (!city) {
    return (
      <Screen title={l.title}>
        <Card
          title={l.noResults}
          onPress={() => router.back()}
          body={l.backToWorld}
        />
      </Screen>
    );
  }

  const money = cityMoneyFormat(city);
  const [low, high] = city.costBands;
  const costLabels: Record<string, string> = {
    free: l.costs.free,
    "under-25": l.costUnder(formatMoney(low, money)),
    "25-to-75": l.costBetween(
      formatMoney(low, money),
      formatMoney(high, money),
    ),
    "over-75": l.costOver(formatMoney(high, money)),
  };
  const priceLabels = {
    free: l.free,
    suggested: l.suggested,
    varies: l.varies,
    about: l.aboutPrice,
    from: l.fromPrice,
    perMonth: l.perMonth,
  };
  const hasBoroughs = all.some((a) => a.borough);
  const areas = [
    ...new Set(
      all
        .filter((a) => !filters.borough || a.borough === filters.borough)
        .map((a) => a.neighbourhood)
        .filter((n): n is string => Boolean(n)),
    ),
  ].sort((a, b) => a.localeCompare(b));

  let shown = filterActivities(all, filters, locale, city.costBands);
  const distances = new Map<string, number>();
  if (here) {
    for (const a of shown)
      if (a.lat != null && a.lng != null)
        distances.set(a.slug, distanceKm(here.lat, here.lng, a.lat, a.lng));
    shown = shown
      .filter((a) => (distances.get(a.slug) ?? Infinity) <= 15)
      .sort((a, b) => distances.get(a.slug)! - distances.get(b.slug)!);
  }

  // Events have no category, price, area, alcohol or search match, so any filter hides them.
  const hideEvents = !eventsOnly && hasActivityFilters(filters);
  const cityEvents = hideEvents
    ? []
    : upcomingEvents(events).filter(
        (e) => e.city === slug && e.kind !== "marathon" && forTopic(e, topic),
      );
  if (eventsOnly) shown = [];
  const count = shown.length + cityEvents.length;

  const set = (patch: Partial<ActivityFilters>) =>
    setFilters((f) => ({ ...f, ...patch }));

  const seg = useSegment("activities");
  const { setSegment } = useApp();
  const arrived = useRef(false);
  const navigation = useNavigation();
  useEffect(
    () =>
      navigation.addListener("beforeRemove" as never, () =>
        setSegment("activities", "cities"),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [navigation],
  );
  useEffect(() => () => setSegment("activities", "cities"), []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (seg === "filters") {
      setSheet(true);
      return;
    }
    if (seg === "cities" && !here && !arrived.current) {
      arrived.current = true;
      setSegment("activities", "cities_here");
      return;
    }
    arrived.current = true;
    if (seg === "cities") {
      router.navigate("/activities");
    } else if (seg === "near" && !here) {
      void turnOnNearby();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seg]);

  async function turnOnNearby() {
    setSegment("activities", "near");
    setStatus(l.locatingNearby);
    const pos = await currentPosition();
    if (!pos) {
      setSegment("activities", "cities_here");
      return setStatus(l.locationFailedNearby);
    }
    setHere(pos);
    setStatus(l.sortedByDistance);
  }

  async function locate() {
    if (here) {
      setHere(null);
      setStatus("");
      setSegment("activities", "cities_here");
      return;
    }
    await turnOnNearby();
  }

  const chip = (
    label: string,
    selected: boolean,
    onPress: () => void,
    key: string,
    icon?: React.ComponentProps<typeof Ionicons>["name"],
  ) => (
    <Pressable
      key={key}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[
        styles.chip,
        icon && styles.iconChip,
        {
          borderColor: selected ? colors.navy : colors.line,
          backgroundColor: selected ? colors["tint-blue"] : glassFill(dark),
        },
      ]}
    >
      {icon ? <Ionicons name={icon} size={15} color={colors.ink} /> : null}
      <Text style={{ color: colors.ink, fontWeight: selected ? "700" : "500" }}>
        {label}
      </Text>
    </Pressable>
  );

  const [openSection, setOpenSection] = useState<string | null>(null);
  const section = (
    key: string,
    title: string,
    summary: string,
    children: React.ReactNode,
  ) => {
    const isOpen = openSection === key;
    return (
      <View key={key} style={[styles.fsection, { borderColor: colors.line }]}>
        <Pressable
          onPress={() => setOpenSection(isOpen ? null : key)}
          accessibilityRole="button"
          accessibilityState={{ expanded: isOpen }}
          style={styles.fsectionHead}
        >
          <View style={{ flex: 1 }}>
            <Text
              style={{ color: colors.ink, fontWeight: "700", fontSize: 16 }}
            >
              {title}
            </Text>
            <Text style={{ color: colors.muted }} numberOfLines={1}>
              {summary}
            </Text>
          </View>
          <Text style={{ color: colors.muted, fontSize: 18 }}>
            {isOpen ? "⌃" : "⌄"}
          </Text>
        </Pressable>
        {isOpen && <View style={styles.wrap}>{children}</View>}
      </View>
    );
  };

  return (
    <Screen title={localized(city.name, locale)} toTop>
      <Glass dark={dark} solid={solid} style={{ gap: 10 }}>
        <TextInput
          value={filters.q}
          onChangeText={(q) => set({ q })}
          placeholder={l.searchCityPlaceholder(localized(city.name, locale))}
          placeholderTextColor={colors.muted}
          style={[
            styles.input,
            {
              borderColor: colors.line,
              backgroundColor: glassFill(dark),
              color: colors.ink,
            },
          ]}
          clearButtonMode="while-editing"
        />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
        >
          {chip(
            l.all,
            !eventsOnly && !filters.category,
            () => {
              setEventsOnly(false);
              set({ category: null });
            },
            "all",
          )}
          {[
            ...ACTIVITY_CATEGORIES.filter((c) =>
              all.some((a) => a.category === c),
            ).map((category) => ({
              category,
              label: categoryLabel(category, l.categories),
            })),
            { category: null, label: messages.events.filter },
          ]
            .sort((a, b) => a.label.localeCompare(b.label, locale))
            .map(({ category, label }) =>
              category == null ? (
                chip(
                  label,
                  eventsOnly,
                  () => {
                    setEventsOnly(!eventsOnly);
                    set({ category: null });
                  },
                  "events",
                  "calendar-outline",
                )
              ) : (
                <CategoryChip
                  key={category}
                  category={category}
                  label={label}
                  selected={filters.category === category}
                  onPress={() => {
                    setEventsOnly(false);
                    set({
                      category: filters.category === category ? null : category,
                    });
                  }}
                  colors={colors}
                />
              ),
            )}
        </ScrollView>
        <Pressable
          accessibilityRole="button"
          onPress={locate}
          style={[
            styles.button,
            {
              flex: 0,
              backgroundColor: colors.green,
              borderColor: colors.green,
            },
          ]}
        >
          <Text style={{ color: colors["on-fill"], fontWeight: "700" }}>
            📍 {here ? l.clearNearby : l.useLocation}
          </Text>
        </Pressable>
        {status ? <Text style={{ color: colors.muted }}>{status}</Text> : null}
        <View style={styles.row}>
          <Text style={{ color: colors.ink, fontWeight: "700", flex: 1 }}>
            {l.cityCount(count)}
          </Text>
          {filters !== EMPTY || eventsOnly ? (
            <Pressable
              onPress={() => {
                setEventsOnly(false);
                setFilters(EMPTY);
              }}
            >
              <Text style={{ color: colors.blue, fontWeight: "700" }}>
                {l.clearAll}
              </Text>
            </Pressable>
          ) : null}
          {(["list", "map"] as const).map((v) => (
            <Pressable
              key={v}
              onPress={() => setView(v)}
              accessibilityRole="button"
              accessibilityState={{ selected: view === v }}
              style={{
                borderWidth: 1,
                borderRadius: 999,
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderColor: view === v ? colors.green : colors.line,
                backgroundColor:
                  view === v ? colors["tint-green"] : glassFill(dark),
              }}
            >
              <Text
                style={{
                  color: view === v ? colors["green-text"] : colors.ink,
                  fontWeight: "600",
                }}
              >
                {v === "list"
                  ? locale === "es"
                    ? "Lista"
                    : "List"
                  : locale === "es"
                    ? "Mapa"
                    : "Map"}
              </Text>
            </Pressable>
          ))}
        </View>
      </Glass>
      {view === "map" && (
        <PinMap
          pins={[
            ...eventPins(cityEvents, locale),
            ...shown
              .filter((a) => a.lat != null && a.lng != null)
              .map((a) => ({
                id: a.slug,
                lat: a.lat as number,
                lng: a.lng as number,
                title: localized(a.name, locale),
                description: categoryLabel(a.category, l.categories),
              })),
          ]}
          onOpen={(id) => {
            if (openEventPin(id, cityEvents)) return;
            const url = shown.find((x) => x.slug === id)?.url;
            if (url) void Linking.openURL(url);
          }}
        />
      )}
      {view === "list" &&
        cityEvents.map((e) => <EventCard key={e.slug} event={e} />)}
      {view === "list" &&
        shown.map((a) => {
          const km = distances.get(a.slug);
          const where = a.address
            ? [a.neighbourhood, a.address].filter(Boolean).join(" · ")
            : [a.where ? localized(a.where, locale) : "", a.neighbourhood]
                .filter(Boolean)
                .join(" · ");
          return (
            <Card
              key={a.slug}
              title={localized(a.name, locale)}
              meta={priceLabel(a.price, priceLabels, money)}
              onPress={() => Linking.openURL(a.url)}
            >
              <CategoryBadge
                category={a.category}
                label={categoryLabel(a.category, l.categories)}
                colors={colors}
              />
              <Text style={{ color: colors.muted }}>
                {a.organization} · {orgTypeLabel(a.orgType, l.orgTypes)}
              </Text>
              <Text style={{ color: colors.ink }}>
                {localized(a.summary, locale)}
              </Text>
              {where ? (
                <Text style={{ color: colors.muted }}>{where}</Text>
              ) : null}
              {km != null ? (
                <Text
                  style={{ color: colors["green-text"], fontWeight: "600" }}
                >
                  {l.away(formatDistance(km, locale))}
                </Text>
              ) : null}
              {a.audience?.length ? (
                <View style={styles.badges}>
                  {a.audience.map((au) => {
                    const alcohol = au === "has-alcohol";
                    return (
                      <Text
                        key={au}
                        style={[
                          styles.badge,
                          alcohol
                            ? {
                                backgroundColor: colors["amber-bg"],
                                color: colors["amber-text"],
                                borderColor: colors["amber-text"],
                                fontWeight: "700",
                              }
                            : {
                                backgroundColor: colors["neutral-bg"],
                                color: colors.ink,
                                borderColor: colors["neutral-line"],
                              },
                        ]}
                      >
                        {alcohol ? "⚠ " : ""}
                        {audienceLabel(au, l.audiences)}
                      </Text>
                    );
                  })}
                </View>
              ) : null}
              {a.note ? (
                <Text style={{ color: colors.ink, fontStyle: "italic" }}>
                  {localized(a.note, locale)}
                </Text>
              ) : null}
              <Text style={{ color: colors.muted, fontSize: 13 }}>
                {l.checked(checkedLabel(a.verified, locale))} · {a.source}
              </Text>
              <Vote
                kind="activity"
                id={a.slug}
                votes={tallies[a.slug]?.votes ?? 0}
                myVote={tallies[a.slug]?.myVote ?? 0}
              />
            </Card>
          );
        })}
      {count === 0 ? (
        eventsOnly ? (
          <Card title={messages.events.empty} />
        ) : (
          <Card title={l.noResults} body={l.noResultsText} />
        )
      ) : null}
      <Text style={{ color: colors.muted, fontSize: 13 }}>{l.pricesNote}</Text>

      <Overlay>
        {sheet && (
          <View style={StyleSheet.absoluteFill}>
            <Pressable style={styles.backdrop} onPress={() => drag.dismiss()} />
            <View
              style={{
                maxHeight: "85%",
                flexShrink: 1,
                overflow: "hidden",
                marginHorizontal: 12,
                borderTopLeftRadius: 24,
                borderTopRightRadius: 24,
              }}
            >
              <Animated.View
                style={[
                  styles.sheet,
                  {
                    flexShrink: 1,
                    overflow: "hidden",
                    borderWidth: 1,
                    borderBottomWidth: 0,
                    paddingBottom: 20 + barInset,
                    backgroundColor: dark
                      ? "rgba(28,42,74,0.72)"
                      : "rgba(255,255,255,0.72)",
                    borderColor: dark
                      ? "rgba(255,255,255,0.14)"
                      : "rgba(13,47,107,0.12)",
                  },
                  drag.style,
                ]}
              >
                <BlurView
                  intensity={50}
                  tint={dark ? "dark" : "light"}
                  style={StyleSheet.absoluteFill}
                />
                <View {...drag.handlers} style={{ paddingBottom: 8 }}>
                  <View
                    style={{
                      alignSelf: "center",
                      width: 40,
                      height: 5,
                      borderRadius: 3,
                      backgroundColor: "#9aa3b2",
                      marginBottom: 10,
                    }}
                  />
                  <Text style={[styles.sheetTitle, { color: colors.navy }]}>
                    {l.filters}
                  </Text>
                </View>
                <ScrollView
                  style={{ flexShrink: 1 }}
                  contentContainerStyle={{ gap: 12 }}
                >
                  {section(
                    "cost",
                    l.cost,
                    filters.cost ? costLabels[filters.cost] : l.allCosts,
                    <>
                      {chip(
                        l.allCosts,
                        !filters.cost,
                        () => set({ cost: null }),
                        "c-all",
                      )}
                      {COST_BANDS.map((b) =>
                        chip(
                          costLabels[b],
                          filters.cost === b,
                          () => set({ cost: b }),
                          b,
                        ),
                      )}
                    </>,
                  )}
                  {hasBoroughs
                    ? section(
                        "borough",
                        l.borough,
                        filters.borough
                          ? l.boroughs[filters.borough]
                          : l.allBoroughs,
                        <>
                          {chip(
                            l.allBoroughs,
                            !filters.borough,
                            () => set({ borough: null, area: null }),
                            "b-all",
                          )}
                          {BOROUGHS.map((b) =>
                            chip(
                              l.boroughs[b],
                              filters.borough === b,
                              () => set({ borough: b, area: null }),
                              b,
                            ),
                          )}
                        </>,
                      )
                    : null}
                  {areas.length
                    ? section(
                        "area",
                        l.area,
                        filters.area ?? l.allAreas,
                        <>
                          {chip(
                            l.allAreas,
                            !filters.area,
                            () => set({ area: null }),
                            "a-all",
                          )}
                          {areas.map((a) =>
                            chip(
                              a,
                              filters.area === a,
                              () => set({ area: a }),
                              a,
                            ),
                          )}
                        </>,
                      )
                    : null}
                  <View
                    style={[
                      styles.row,
                      styles.fsection,
                      { borderColor: colors.line },
                    ]}
                  >
                    <Text
                      style={{
                        color: colors.ink,
                        flex: 1,
                        fontWeight: "700",
                        fontSize: 16,
                      }}
                    >
                      {l.showAlcohol}
                    </Text>
                    <Switch
                      value={filters.alcohol}
                      onValueChange={(alcohol) => set({ alcohol })}
                    />
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => drag.dismiss()}
                    style={[
                      styles.button,
                      {
                        backgroundColor: colors.green,
                        borderColor: colors.green,
                      },
                    ]}
                  >
                    <Text
                      style={{ color: colors["on-fill"], fontWeight: "700" }}
                    >
                      {l.cityCount(count)}
                    </Text>
                  </Pressable>
                </ScrollView>
              </Animated.View>
            </View>
          </View>
        )}
      </Overlay>
    </Screen>
  );
}

const styles = StyleSheet.create({
  iconChip: { flexDirection: "row", alignItems: "center", gap: 6 },
  fsection: { borderWidth: 1, borderRadius: 12, padding: 12, gap: 10 },
  fsectionHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: 44,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    minHeight: 44,
    fontSize: 16,
  },
  chips: { gap: 8, paddingVertical: 2 },
  chip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 14,
    minHeight: 36,
    justifyContent: "center",
  },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  button: {
    flex: 1,
    borderWidth: 1.5,
    borderRadius: 8,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 10,
  },
  badges: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  badge: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
    fontSize: 13,
    overflow: "hidden",
  },
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)" },
  sheet: {
    padding: 20,
    paddingBottom: 20,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    shadowColor: "#000",
    shadowOpacity: 0.3,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 16,
  },
  sheetTitle: { fontSize: 22, fontWeight: "700" },
  label: { fontWeight: "700", textTransform: "uppercase", fontSize: 13 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
