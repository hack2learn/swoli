import { useSegment } from "../../../lib/tab-bar";
import { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput } from "react-native";
import { router, useFocusEffect, usePathname } from "expo-router";
import { forTopic, localized, upcomingEvents } from "@swoli/resources";
import { Card, Screen } from "../../../lib/ui";
import { useApp } from "../../../lib/app";
import { glassFill, Glass, useAccessibility } from "../../../lib/glass";
import { currentPosition, distanceKm } from "../../../lib/location";

export default function Activities() {
  const { locale, content, messages, colors, dark, topic, events } = useApp();
  const { solid } = useAccessibility();
  const l = messages.activities;
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");

  const needle = query.trim().toLocaleLowerCase(locale);
  const cities = content.activityCities.filter((city) =>
    localized(city.name, locale).toLocaleLowerCase(locale).includes(needle),
  );
  const upcoming = upcomingEvents(events);
  const count = (slug: string) =>
    content.activities.filter((a) => a.city === slug).length +
    upcoming.filter(
      (e) => e.city === slug && e.kind !== "marathon" && forTopic(e, topic),
    ).length;

  const busy = useRef(false);
  async function locate() {
    if (busy.current) return;
    busy.current = true;
    try {
      await findNearest();
    } finally {
      busy.current = false;
    }
  }

  async function findNearest() {
    setStatus(l.locating);
    const pos = await currentPosition();
    if (!pos) {
      setSegment("activities", "cities");
      return setStatus(l.locationFailed);
    }
    let nearest: { slug: string; name: string; km: number } | undefined;
    for (const city of content.activityCities) {
      const km = distanceKm(pos.lat, pos.lng, city.center[1], city.center[0]);
      if (!nearest || km < nearest.km)
        nearest = { slug: city.slug, name: localized(city.name, locale), km };
    }
    if (!nearest) return setStatus(l.noCityNear);
    if (nearest.km <= 300) {
      setStatus("");
      router.navigate(`/activities/${nearest.slug}`);
      return;
    }
    setStatus(l.nearYou(nearest.name, `${Math.round(nearest.km)} km`));
  }

  const seg = useSegment("activities");
  const { setSegment } = useApp();
  const path = usePathname();
  useFocusEffect(
    useCallback(() => {
      setSegment("activities", "cities");
      setStatus("");
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );
  useEffect(() => {
    if (path !== "/activities") return;
    if (seg === "near") void locate();
    else setStatus("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seg]);
  return (
    <Screen title={l.title} toTop>
      <Glass dark={dark} solid={solid} style={{ gap: 10 }}>
        <Text style={{ color: colors.ink }}>{l.lead}</Text>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={l.searchPlaceholder}
          placeholderTextColor={colors.muted}
          accessibilityLabel={l.searchLabel}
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
        <Pressable
          accessibilityRole="button"
          onPress={locate}
          style={[
            styles.button,
            { backgroundColor: colors.green, borderColor: colors.green },
          ]}
        >
          <Text style={{ color: colors["on-fill"], fontWeight: "700" }}>
            📍 {l.useLocation}
          </Text>
        </Pressable>
        {status ? (
          <Text
            accessibilityLiveRegion="polite"
            style={{ color: colors.muted }}
          >
            {status}
          </Text>
        ) : null}
      </Glass>
      {cities.map((city) => (
        <Card
          key={city.slug}
          title={localized(city.name, locale)}
          meta={`${city.country} · ${l.cityCount(count(city.slug))}`}
          body={localized(city.summary, locale)}
          onPress={() => router.push(`/activities/${city.slug}`)}
        />
      ))}
      {cities.length === 0 ? (
        <Card title={l.noResults} body={l.noResultsText} />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  input: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    minHeight: 44,
    fontSize: 16,
  },
  button: {
    borderWidth: 1.5,
    borderRadius: 8,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
  },
});
