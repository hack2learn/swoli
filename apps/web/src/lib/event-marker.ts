import type { Map as MapLibreMap } from "maplibre-gl";
import type { ActivityMapPoint } from "../components/ActivityMap.tsx";

/** Diamond pins with a star, so events differ from the round pins by shape as well as color. */
export function addEventMarkers(
  maplibre: typeof import("maplibre-gl"),
  map: MapLibreMap,
  points: readonly ActivityMapPoint[],
): void {
  // Events at the same spot share one pin.
  const spots = new Map<string, ActivityMapPoint[]>();
  for (const point of points) {
    const key = `${point.lat},${point.lng}`;
    const spot = spots.get(key);
    if (spot) spot.push(point);
    else spots.set(key, [point]);
  }

  for (const spot of spots.values()) {
    const el = document.createElement("button");
    el.type = "button";
    el.className = "event-pin";
    el.setAttribute("aria-label", spot.map((p) => p.name).join(", "));
    const star = document.createElement("span");
    star.textContent = "★";
    star.setAttribute("aria-hidden", "true");
    el.append(star);

    // Built from text nodes, so names can never inject markup.
    const box = document.createElement("div");
    box.className = "map-popup";
    for (const point of spot) {
      const link = document.createElement("a");
      link.href = point.href;
      link.textContent = point.name;
      const detail = document.createElement("div");
      detail.textContent = point.detail;
      box.append(link, detail);
    }

    new maplibre.Marker({ element: el })
      .setLngLat([spot[0]!.lng, spot[0]!.lat])
      .setPopup(
        new maplibre.Popup({ offset: 16, maxWidth: "260px" }).setDOMContent(
          box,
        ),
      )
      .addTo(map);
  }
}
