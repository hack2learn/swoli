import { StyleSheet, View } from "react-native";
import MapView, { Marker } from "react-native-maps";
import { useApp } from "./app";

export interface Pin {
  id: string;
  lat: number;
  lng: number;
  title: string;
  description?: string;
  color?: string;
}

/** A map of pins, fitted to show them all. Taps on a pin's callout call onOpen. */
export function PinMap({ pins, height = 420, onOpen }: { pins: Pin[]; height?: number; onOpen?: (id: string) => void }) {
  const { dark } = useApp();
  if (pins.length === 0) return null;
  const lats = pins.map((p) => p.lat);
  const lngs = pins.map((p) => p.lng);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);
  const region = {
    latitude: (minLat + maxLat) / 2,
    longitude: (minLng + maxLng) / 2,
    latitudeDelta: Math.max((maxLat - minLat) * 1.4, 0.01),
    longitudeDelta: Math.max((maxLng - minLng) * 1.4, 0.01),
  };
  return (
    <View style={[styles.wrap, { height }]}>
      <MapView
        style={StyleSheet.absoluteFill}
        initialRegion={region}
        userInterfaceStyle={dark ? "dark" : "light"}
        accessibilityLabel="Map"
      >
        {pins.map((p) => (
          <Marker
            key={p.id}
            coordinate={{ latitude: p.lat, longitude: p.lng }}
            title={p.title}
            description={p.description}
            pinColor={p.color}
            onCalloutPress={() => onOpen?.(p.id)}
          />
        ))}
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { borderRadius: 14, overflow: "hidden" },
});
