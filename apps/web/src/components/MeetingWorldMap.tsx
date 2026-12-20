import { useEffect, useRef } from "react";
import "maplibre-gl/dist/maplibre-gl.css";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import type { GeoJSONSource, Marker } from "maplibre-gl";

/** [lng, lat, meetings at that place, one meeting's id], as sent by /api/meeting-places. */
export type MeetingPlace = [number, number, number, number];

interface Props {
  apiKey: string;
  region: string;
  /** Where to fetch the places from. */
  placesUrl: string;
  /** The finder's path, for links to a meeting or to the meetings near a place. */
  basePath: string;
  // "count" has {n} where the number goes (functions cannot be passed to the browser).
  labels: { map: string; count: string; none: string };
}

function pageIsDark(): boolean {
  const chosen = document.documentElement.dataset.theme;
  if (chosen) return chosen === "dark";
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

export function shortCount(n: number): string {
  return n >= 1000 ? `${Math.round(n / 100) / 10}k` : String(n);
}

/** Clusters are HTML markers, so each number sits inside its own circle and never over a neighbour. */
export default function MeetingWorldMap({
  apiKey,
  region,
  placesUrl,
  basePath,
  labels,
}: Props) {
  const container = useRef<HTMLDivElement>(null);
  const status = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    let cancelled = false;
    let remove = () => {};
    (async () => {
      const [maplibre, places] = await Promise.all([
        import("maplibre-gl"),
        fetch(placesUrl).then((r) =>
          r.ok ? (r.json() as Promise<MeetingPlace[]>) : [],
        ),
      ]);
      maplibre.setWorkerUrl(workerUrl);
      if (cancelled || !container.current) return;
      const total = places.reduce((sum, p) => sum + p[2], 0);
      if (status.current)
        status.current.textContent = total
          ? labels.count.replace("{n}", total.toLocaleString())
          : labels.none;

      const map = new maplibre.Map({
        container: container.current,
        style: `https://maps.geo.${region}.amazonaws.com/v2/styles/Standard/descriptor?key=${apiKey}&poi-density=VerySparse&color-scheme=${pageIsDark() ? "Dark" : "Light"}`,
        // Fit the whole world to the map's width; ±90° is infinite in Mercator, so stop near the inhabited edges.
        bounds: [
          [-180, -58],
          [180, 78],
        ],
        cooperativeGestures: true,
        attributionControl: { compact: true },
      });
      remove = () => map.remove();
      map.addControl(
        new maplibre.NavigationControl({ showCompass: false }),
        "top-right",
      );

      map.on("load", () => {
        // A round globe on phone-sized screens, a flat map elsewhere.
        map.setProjection({
          type: matchMedia("(max-width: 40rem)").matches ? "globe" : "mercator",
        });
        map.addSource("places", {
          type: "geojson",
          cluster: true,
          clusterRadius: 60,
          clusterMaxZoom: 14,
          clusterProperties: { n: ["+", ["get", "n"]] },
          data: {
            type: "FeatureCollection",
            features: places.map(([lng, lat, n, id]) => ({
              type: "Feature",
              geometry: { type: "Point", coordinates: [lng, lat] },
              properties: { n, id },
            })),
          },
        });
        // An invisible layer, so the source's features can be queried for the markers.
        map.addLayer({
          id: "places",
          type: "circle",
          source: "places",
          paint: { "circle-opacity": 0, "circle-radius": 1 },
        });

        const shown = new Map<string, Marker>();
        const draw = () => {
          const next = new Map<string, Marker>();
          for (const f of map.querySourceFeatures("places")) {
            const p = f.properties as {
              cluster?: boolean;
              cluster_id?: number;
              n: number;
              id: number;
            };
            const key = p.cluster ? `c${p.cluster_id}` : `p${p.id}`;
            if (next.has(key)) continue;
            const old = shown.get(key);
            if (old) {
              next.set(key, old);
              continue;
            }
            const [lng, lat] = (
              f.geometry as unknown as { coordinates: [number, number] }
            ).coordinates;
            const el = document.createElement("a");
            el.className = p.n > 1 ? "world-cluster" : "world-pin";
            if (p.n > 1) {
              const size = Math.min(58, 30 + Math.log2(p.n) * 3);
              el.style.width = el.style.height = `${size}px`;
              el.textContent = shortCount(p.n);
            }
            el.setAttribute(
              "aria-label",
              labels.count.replace("{n}", String(p.n)),
            );
            if (p.cluster) {
              el.href = "#";
              el.addEventListener("click", async (e) => {
                e.preventDefault();
                const zoom = await (
                  map.getSource("places") as GeoJSONSource
                ).getClusterExpansionZoom(p.cluster_id!);
                map.easeTo({ center: [lng, lat], zoom });
              });
            } else {
              el.href =
                p.n === 1
                  ? `${basePath}/${p.id}`
                  : `${basePath}?lat=${lat}&lng=${lng}&r=1`;
            }
            next.set(
              key,
              new maplibre.Marker({ element: el })
                .setLngLat([lng, lat])
                .addTo(map),
            );
          }
          for (const [key, marker] of shown)
            if (!next.has(key)) marker.remove();
          shown.clear();
          for (const [key, marker] of next) shown.set(key, marker);
        };
        map.on("moveend", draw);
        map.on("sourcedata", (e) => {
          if (e.sourceId === "places" && e.isSourceLoaded) draw();
        });
      });
    })();
    return () => {
      cancelled = true;
      remove();
    };
  }, [apiKey, region, placesUrl, basePath, labels]);

  return (
    <div className="activity-map is-city">
      <p ref={status} aria-live="polite" />
      <div
        ref={container}
        className="meeting-map-canvas activity-map-canvas"
        role="region"
        aria-label={labels.map}
      />
    </div>
  );
}
