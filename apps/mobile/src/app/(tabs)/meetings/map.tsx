import { useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import MapView, { Marker, type Region } from "react-native-maps";
import { router } from "expo-router";
import { Screen } from "../../../lib/ui";
import { useApp } from "../../../lib/app";
import { fetchPlaces, type Place } from "../../../lib/meetings";

const T = {
  en: {
    title: "World map",
    loading: "Loading meetings…",
    failed: "Couldn't load the map right now. Try again later.",
    count: (n: number) => `${n.toLocaleString("en")} in-person meetings`,
  },
  es: {
    title: "Mapa mundial",
    loading: "Cargando reuniones…",
    failed: "No se pudo cargar el mapa. Inténtalo más tarde.",
    count: (n: number) => `${n.toLocaleString("es")} reuniones presenciales`,
  },
};

const WORLD: Region = {
  latitude: 20,
  longitude: 0,
  latitudeDelta: 140,
  longitudeDelta: 360,
};

export default function WorldMap() {
  const { locale, topic, colors, dark } = useApp();
  const t = locale === "es" ? T.es : T.en;
  const map = useRef<MapView>(null);
  const [places, setPlaces] = useState<Place[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [view, setView] = useState<Region>(WORLD);

  useEffect(() => {
    fetchPlaces(locale, topic).then(setPlaces, () => setFailed(true));
  }, [locale, topic]);

  const total = useMemo(
    () => places?.reduce((sum, p) => sum + p[2], 0) ?? 0,
    [places],
  );
  const groups = useMemo(() => cluster(places ?? [], view), [places, view]);

  return (
    <Screen title={t.title}>
      <Text style={{ color: colors.muted }}>
        {failed ? t.failed : places ? t.count(total) : t.loading}
      </Text>
      <View style={styles.wrap}>
        <MapView
          style={StyleSheet.absoluteFill}
          ref={map}
          initialRegion={WORLD}
          onRegionChangeComplete={setView}
          userInterfaceStyle={dark ? "dark" : "light"}
          accessibilityLabel={t.title}
        >
          {groups.map((g) => (
            <Marker
              key={g.key}
              coordinate={{ latitude: g.lat, longitude: g.lng }}
              tracksViewChanges={false}
              accessibilityLabel={`${g.n}`}
              onPress={() => {
                // shortcut: a single place with several meetings opens one of them; list them all if people ask.
                if (
                  g.places === 1 &&
                  (g.n === 1 || view.latitudeDelta < 0.02)
                ) {
                  router.push(`/meetings/${g.id}`);
                  return;
                }
                map.current?.animateToRegion(
                  {
                    latitude: g.lat,
                    longitude: g.lng,
                    latitudeDelta: Math.max(view.latitudeDelta / 4, 0.005),
                    longitudeDelta: Math.max(view.longitudeDelta / 4, 0.005),
                  },
                  350,
                );
              }}
            >
              <View
                style={[
                  styles.bubble,
                  {
                    backgroundColor: colors.green,
                    height: size(g.n),
                    minWidth: size(g.n),
                    borderRadius: size(g.n) / 2,
                  },
                ]}
              >
                <Text style={styles.count}>{short(g.n)}</Text>
              </View>
            </Marker>
          ))}
        </MapView>
      </View>
    </Screen>
  );
}

const size = (n: number) => Math.min(58, 30 + Math.log2(n) * 3);
const short = (n: number) =>
  n >= 1000 ? `${Math.round(n / 100) / 10}k` : `${n}`;

/** Groups the visible places into an 8×8 grid, summing their meetings. */
function cluster(places: Place[], r: Region) {
  const cellLat = r.latitudeDelta / 8;
  const cellLng = r.longitudeDelta / 8;
  const south = r.latitude - r.latitudeDelta / 2;
  const north = r.latitude + r.latitudeDelta / 2;
  const west = r.longitude - r.longitudeDelta / 2;
  const east = r.longitude + r.longitudeDelta / 2;
  const cells = new Map<
    string,
    { lat: number; lng: number; n: number; places: number; id: number }
  >();
  for (const [lng, lat, n, id] of places) {
    if (lat < south || lat > north) continue;
    // The world view spans the whole date line, so only filter longitude when zoomed in.
    if (r.longitudeDelta < 360 && (lng < west || lng > east)) continue;
    const key = `${Math.floor(lat / cellLat)}:${Math.floor(lng / cellLng)}`;
    const c = cells.get(key);
    if (c) {
      c.lat += lat * n;
      c.lng += lng * n;
      c.n += n;
      c.places += 1;
    } else cells.set(key, { lat: lat * n, lng: lng * n, n, places: 1, id });
  }
  return [...cells.entries()].map(([key, c]) => ({
    key,
    id: c.id,
    n: c.n,
    places: c.places,
    lat: c.lat / c.n,
    lng: c.lng / c.n,
  }));
}

const styles = StyleSheet.create({
  wrap: { height: 560, borderRadius: 14, overflow: "hidden" },
  bubble: {
    paddingHorizontal: 6,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#ffffff",
  },
  count: { color: "#ffffff", fontWeight: "800", fontSize: 12 },
});
