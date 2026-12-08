/** Where to get directions to a point. These open the visitor's own maps; nothing is sent until they click. */
export function directionsLinks(lat: number, lng: number) {
  const point = `${lat},${lng}`;
  return {
    google: `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(point)}`,
    apple: `https://maps.apple.com/?daddr=${encodeURIComponent(point)}`,
    osm: `https://www.openstreetmap.org/directions?to=${encodeURIComponent(point)}`,
  };
}

/** A tel: link for a dial-in number, keeping the characters that make one-tap dialling work (+ , * #). */
export function telHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+*#,;]/g, "")}`;
}

/** Only web links are ever shown as links, whatever a source sent. */
export function isWebUrl(value: string | null | undefined): value is string {
  if (!value) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}
