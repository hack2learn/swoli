import { Platform } from "react-native";

/** Opens the device's own maps app with directions to a point. */
export function directionsUrl(lat: number, lng: number): string {
  return Platform.OS === "ios"
    ? `http://maps.apple.com/?daddr=${lat},${lng}`
    : `geo:0,0?q=${lat},${lng}`;
}
