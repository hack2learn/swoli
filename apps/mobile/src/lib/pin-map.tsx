import { useMemo, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import MapView, { Marker, type Region } from "react-native-maps";
import { useApp } from "./app";

export interface Pin {
  id: string;
  lat: number;
  lng: number;
  title: string;
  description?: string;
  color?: string;
  /** Drawn as a diamond, outside the clusters. */
  event?: boolean;
}

/** A map of pins, fitted to show them all. Taps on a pin's callout call onOpen. */
export function PinMap({
  pins,
  height = 420,
  minSpan = 0.01,
  onOpen,
}: {
  pins: Pin[];
  height?: number;
  /** Smallest visible span in degrees, so the map shows enough of the area around the pins. */
  minSpan?: number;
  onOpen?: (id: string) => void;
}) {
  const { dark, colors, messages } = useApp();
  const map = useRef<MapView>(null);
  const [view, setView] = useState<Region | null>(null);
  const lats = pins.map((p) => p.lat);
  const lngs = pins.map((p) => p.lng);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);
  const region = {
    latitude: (minLat + maxLat) / 2,
    longitude: (minLng + maxLng) / 2,
    latitudeDelta: Math.max((maxLat - minLat) * 1.8, minSpan),
    longitudeDelta: Math.max((maxLng - minLng) * 1.8, minSpan),
  };
  const current = view ?? region;
  const groups = useMemo(
    () =>
      cluster(
        pins.filter((p) => !p.event),
        current,
      ),
    [pins, current],
  );
  // Events at the same spot share one pin.
  const spots = [
    ...Map.groupBy(
      pins.filter((p) => p.event),
      (p) => `${p.lat},${p.lng}`,
    ),
  ];
  if (pins.length === 0) return null;
  return (
    <View style={[styles.wrap, { height }]}>
      <MapView
        style={StyleSheet.absoluteFill}
        ref={map}
        initialRegion={region}
        onRegionChangeComplete={setView}
        userInterfaceStyle={dark ? "dark" : "light"}
        accessibilityLabel="Map"
      >
        {groups.map((g) =>
          g.pins.length === 1 ? (
            <Marker
              key={g.pins[0].id}
              coordinate={{ latitude: g.pins[0].lat, longitude: g.pins[0].lng }}
              title={g.pins[0].title}
              description={g.pins[0].description}
              pinColor={g.pins[0].color}
              onCalloutPress={() => onOpen?.(g.pins[0].id)}
            />
          ) : (
            <Marker
              key={`c-${g.key}`}
              coordinate={{ latitude: g.lat, longitude: g.lng }}
              tracksViewChanges={false}
              accessibilityLabel={`${g.pins.length}`}
              onPress={() => {
                const lats = g.pins.map((p) => p.lat);
                const lngs = g.pins.map((p) => p.lng);
                const dLat = Math.max(...lats) - Math.min(...lats);
                const dLng = Math.max(...lngs) - Math.min(...lngs);
                map.current?.animateToRegion(
                  {
                    latitude: g.lat,
                    longitude: g.lng,
                    latitudeDelta: Math.max(
                      dLat * 1.6,
                      current.latitudeDelta / 3,
                      0.002,
                    ),
                    longitudeDelta: Math.max(
                      dLng * 1.6,
                      current.longitudeDelta / 3,
                      0.002,
                    ),
                  },
                  350,
                );
              }}
            >
              <View style={[styles.bubble, { backgroundColor: colors.green }]}>
                <Text style={styles.count}>{g.pins.length}</Text>
              </View>
            </Marker>
          ),
        )}
        {spots.map(([key, list]) => {
          const first = list[0]!;
          const title =
            list.length === 1
              ? first.title
              : messages.events.count(list.length);
          return (
            <Marker
              key={`e-${key}`}
              coordinate={{ latitude: first.lat, longitude: first.lng }}
              title={title}
              description={
                list.length === 1
                  ? first.description
                  : list.map((p) => p.title).join(", ")
              }
              accessibilityLabel={title}
              onCalloutPress={() => onOpen?.(first.id)}
            >
              <View style={styles.diamondBox}>
                <View
                  style={[
                    styles.diamond,
                    {
                      backgroundColor: colors["amber-bg"],
                      borderColor: colors["amber-text"],
                    },
                  ]}
                />
                <Text style={{ color: colors["amber-text"], fontSize: 16 }}>
                  ★
                </Text>
              </View>
            </Marker>
          );
        })}
      </MapView>
    </View>
  );
}

/** Groups pins that would sit within about 1/8 of the visible map of each other. */
function cluster(pins: Pin[], r: Region) {
  const cellLat = r.latitudeDelta / 8;
  const cellLng = r.longitudeDelta / 8;
  const cells = new Map<string, Pin[]>();
  for (const p of pins) {
    const key = `${Math.floor(p.lat / cellLat)}:${Math.floor(p.lng / cellLng)}`;
    const list = cells.get(key);
    if (list) list.push(p);
    else cells.set(key, [p]);
  }
  return [...cells.entries()].map(([key, list]) => ({
    key,
    pins: list,
    lat: list.reduce((sum, p) => sum + p.lat, 0) / list.length,
    lng: list.reduce((sum, p) => sum + p.lng, 0) / list.length,
  }));
}

const styles = StyleSheet.create({
  wrap: { borderRadius: 14, overflow: "hidden" },
  bubble: {
    minWidth: 34,
    height: 34,
    paddingHorizontal: 8,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#ffffff",
  },
  diamondBox: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
  },
  diamond: {
    position: "absolute",
    width: 24,
    height: 24,
    borderWidth: 2,
    transform: [{ rotate: "45deg" }],
  },
  count: { color: "#ffffff", fontWeight: "800", fontSize: 14 },
});
