import type { Map as MapLibreMap } from "maplibre-gl";
import type { ActivityMapPoint } from "../components/ActivityMap.tsx";

/** Events at the same spot share one pin. */
export function eventSpots(
  points: readonly ActivityMapPoint[],
): ActivityMapPoint[][] {
  const spots = new Map<string, ActivityMapPoint[]>();
  for (const point of points) {
    const key = `${point.lat},${point.lng}`;
    const spot = spots.get(key);
    if (spot) spot.push(point);
    else spots.set(key, [point]);
  }
  return [...spots.values()];
}

/** The spots as features of a clustered source, so event pins group with the other pins. */
export function eventFeatures(points: readonly ActivityMapPoint[]) {
  return eventSpots(points).map((spot) => ({
    type: "Feature" as const,
    geometry: {
      type: "Point" as const,
      coordinates: [spot[0]!.lng, spot[0]!.lat],
    },
    properties: {
      event: true,
      ids: `|${spot.map((p) => p.id).join("|")}|`,
      items: JSON.stringify(
        spot.map(({ name, detail, href }) => ({ name, detail, href })),
      ),
    },
  }));
}

/** A link and a line of detail for each event. Built from text nodes, so names can never inject markup. */
export function eventLinks(
  events: readonly { name: string; detail: string; href: string }[],
): HTMLElement[] {
  return events.flatMap((event) => {
    const link = document.createElement("a");
    link.href = event.href;
    link.textContent = event.name;
    const detail = document.createElement("div");
    detail.textContent = event.detail;
    return [link, detail];
  });
}

const focusedIcon = (
  focused: string,
): import("maplibre-gl").ExpressionSpecification => [
  "case",
  ["in", `|${focused}|`, ["get", "ids"]],
  "event-pin-focus",
  "event-pin",
];

/** A diamond with a star, so events differ from the round pins by shape as well as color. */
function diamond(size: number, fill: string, ink: string): ImageData {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const c = canvas.getContext("2d")!;
  const mid = size / 2;
  c.beginPath();
  c.moveTo(mid, 2);
  c.lineTo(size - 2, mid);
  c.lineTo(mid, size - 2);
  c.lineTo(2, mid);
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  c.lineWidth = size / 16;
  c.strokeStyle = ink;
  c.stroke();
  c.fillStyle = ink;
  c.font = `${size * 0.46}px sans-serif`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText("★", mid, mid);
  return c.getImageData(0, 0, size, size);
}

/** The "event-points" layer: the unclustered event features of a source. */
export function addEventLayer(
  map: MapLibreMap,
  source: string,
  scale: number,
  color: (name: string, fallback: string) => string,
): void {
  const fill = color("amber-bg", "#fff3d6");
  const ink = color("amber-text", "#7a4b00");
  const image = (size: number, a: string, b: string) =>
    diamond(Math.round(size * scale * 2), a, b);
  map.addImage("event-pin", image(34, fill, ink), { pixelRatio: 2 });
  map.addImage(
    "event-pin-focus",
    image(44, color("help", "#c23b1e"), "#ffffff"),
    { pixelRatio: 2 },
  );
  map.addLayer({
    id: "event-points",
    type: "symbol",
    source,
    filter: ["has", "event"],
    layout: { "icon-image": focusedIcon(""), "icon-allow-overlap": true },
  });
}

/** Highlights the pin of one event (by point id); any other id clears the highlight. */
export function focusEventPin(map: MapLibreMap, id: string): void {
  if (map.getLayer("event-points")) {
    map.setLayoutProperty("event-points", "icon-image", focusedIcon(id));
  }
}
