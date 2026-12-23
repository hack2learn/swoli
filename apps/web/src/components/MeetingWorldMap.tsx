import { useEffect, useRef } from "react";
import "maplibre-gl/dist/maplibre-gl.css";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import type {
  ExpressionSpecification,
  FilterSpecification,
  GeoJSONSource,
  Marker,
} from "maplibre-gl";
import { countAreas, polygonBounds, type Area } from "../lib/map-areas.ts";
import { eventFeatures, eventLinks } from "../lib/event-marker.ts";
import type { ActivityMapPoint } from "./ActivityMap.tsx";

/** [lng, lat, meetings at that place, one meeting's id], as sent by /api/meeting-places. */
export type MeetingPlace = [number, number, number, number];

interface Props {
  apiKey: string;
  region: string;
  /** Where to fetch the places from. */
  placesUrl: string;
  /** The finder's path, for links to a meeting or to the meetings near a place. */
  basePath: string;
  /** Which of an area's names the heat map shows. */
  locale: "en" | "es";
  /** Meeting marathons, drawn as diamond pins on both views. */
  eventPins: ActivityMapPoint[];
  // "{n}" and "{name}" mark where values go (functions cannot be passed to the browser).
  labels: {
    map: string;
    count: string;
    none: string;
    heatMap: string;
    heatMapError: string;
    pinMap: string;
    areaCount: string;
  };
}

function pageIsDark(): boolean {
  const chosen = document.documentElement.dataset.theme;
  if (chosen) return chosen === "dark";
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

export function shortCount(n: number): string {
  return n >= 1000 ? `${Math.round(n / 100) / 10}k` : String(n);
}

/** Heat map shades: each starts at its count and runs up to the next. More
 * meetings are deeper on a light map and brighter on a dark one. */
const HEAT: [number, light: string, dark: string][] = [
  [1, "#ffffcc", "#3b2667"],
  [100, "#ffeda0", "#55287e"],
  [300, "#fed976", "#702b8c"],
  [500, "#feb24c", "#8f2f8a"],
  [1000, "#fd8d3c", "#b0377f"],
  [2000, "#fc4e2a", "#cf4a68"],
  [5000, "#e31a1c", "#e5654f"],
  [10000, "#bd0026", "#f58f45"],
  [50000, "#800026", "#ffc857"],
];

/** Clusters are HTML markers, so each number sits inside its own circle and never over a neighbour. */
export default function MeetingWorldMap({
  apiKey,
  region,
  placesUrl,
  basePath,
  locale,
  eventPins,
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
      const totalText = total
        ? labels.count.replace("{n}", total.toLocaleString())
        : labels.none;
      if (status.current) status.current.textContent = totalText;

      const dark = pageIsDark();
      const shades = HEAT.map(
        ([from, light, night]) => [from, dark ? night : light] as const,
      );
      const map = new maplibre.Map({
        container: container.current,
        style: `https://maps.geo.${region}.amazonaws.com/v2/styles/Standard/descriptor?key=${apiKey}&poi-density=VerySparse&color-scheme=${dark ? "Dark" : "Light"}`,
        // Fit the whole world to the map's width; ±90° is infinite in Mercator, so stop near the inhabited edges.
        bounds: [
          [-180, -58],
          [180, 78],
        ],
        cooperativeGestures: true,
        attributionControl: { compact: true },
      });
      remove = () => map.remove();
      map.getContainer().classList.toggle("is-dark", dark);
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
            features: [
              ...places.map(([lng, lat, n, id]) => ({
                type: "Feature" as const,
                geometry: {
                  type: "Point" as const,
                  coordinates: [lng, lat],
                },
                properties: { n, id },
              })),
              // Each event spot counts as one in the circle it groups into.
              ...eventFeatures(eventPins).map((f) => ({
                ...f,
                properties: { ...f.properties, n: 1 },
              })),
            ],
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
              ids?: string;
              items?: string;
            };
            const key = p.cluster ? `c${p.cluster_id}` : (p.ids ?? `p${p.id}`);
            if (next.has(key)) continue;
            const old = shown.get(key);
            if (old) {
              next.set(key, old);
              continue;
            }
            const [lng, lat] = (
              f.geometry as unknown as { coordinates: [number, number] }
            ).coordinates;
            if (p.items) {
              const items = JSON.parse(p.items) as Parameters<
                typeof eventLinks
              >[0];
              const pin = document.createElement("button");
              pin.type = "button";
              pin.className = "event-pin";
              pin.setAttribute(
                "aria-label",
                items.map((i) => i.name).join(", "),
              );
              const star = document.createElement("span");
              star.textContent = "★";
              star.setAttribute("aria-hidden", "true");
              pin.append(star);
              const box = document.createElement("div");
              box.className = "map-popup";
              box.append(...eventLinks(items));
              next.set(
                key,
                new maplibre.Marker({ element: pin })
                  .setLngLat([lng, lat])
                  .setPopup(
                    new maplibre.Popup({
                      offset: 16,
                      maxWidth: "260px",
                    }).setDOMContent(box),
                  )
                  .addTo(map),
              );
              continue;
            }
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

        // The heat map is what a visit opens on; the button switches to the pins.
        const button = document.createElement("button");
        button.type = "button";
        button.className = "world-heat-toggle";
        button.textContent = labels.pinMap;
        button.setAttribute("aria-pressed", "false");
        const control = document.createElement("div");
        control.className =
          "maplibregl-ctrl maplibregl-ctrl-group world-heat-control";
        control.append(button);
        map.addControl(
          { onAdd: () => control, onRemove: () => control.remove() },
          "top-left",
        );

        // closeOnClick would remove the popup that the same click has just moved.
        const popup = new maplibre.Popup({
          closeOnClick: false,
          className: "world-heat-popup",
        });
        const layers = ["areas-fill", "areas-line", "areas-count"];

        // The legend shows only while the heat map is on (CSS).
        const legend = document.createElement("ul");
        legend.className = "maplibregl-ctrl world-heat-legend";
        legend.setAttribute("aria-label", labels.heatMap);
        shades.forEach(([from, color], i) => {
          const next = shades[i + 1]?.[0];
          const item = document.createElement("li");
          const swatch = document.createElement("span");
          swatch.style.background = color;
          item.append(
            swatch,
            next
              ? `${from.toLocaleString()}–${(next - 1).toLocaleString()}`
              : `${from.toLocaleString()}+`,
          );
          legend.append(item);
        });
        map.addControl(
          { onAdd: () => legend, onRemove: () => legend.remove() },
          "bottom-left",
        );
        const water: string[] = [];
        let areas: Area[] | undefined;
        let on = false;

        // Countries, or with one country opened, its states and the other countries.
        const showStates = (open: string | null) => {
          const isState = ["==", ["get", "state"], true];
          const isOpen = ["==", ["get", "country"], open];
          const filter = (
            open === null
              ? ["!", isState]
              : [
                  "any",
                  ["all", isState, isOpen],
                  ["all", ["!", isState], ["!", isOpen]],
                ]
          ) as FilterSpecification;
          for (const id of layers) map.setFilter(id, filter);
        };

        const load = async () => {
          const res = await fetch("/images/map-areas.json");
          if (!res.ok) throw new Error(`map areas: ${res.status}`);
          const data = (await res.json()) as {
            type: "FeatureCollection";
            features: Area[];
          };
          if (cancelled) return;
          countAreas(data.features, places);
          areas = data.features;
          map.addSource("areas", { type: "geojson", data, generateId: true });
          map.addLayer({
            id: "areas-fill",
            type: "fill",
            source: "areas",
            paint: {
              "fill-color": [
                "step",
                ["get", "n"],
                "rgba(0,0,0,0)",
                ...shades.flat(),
              ] as unknown as ExpressionSpecification,
              "fill-opacity": 0.7,
            },
          });
          map.addLayer({
            id: "areas-line",
            type: "line",
            source: "areas",
            paint: {
              "line-color": dark ? "#8b93a7" : "#555",
              "line-width": 0.5,
            },
          });
          // The map's own water again, above the shading, so lakes and rivers stay
          // the same blue as on the pin map.
          for (const layer of map.getStyle().layers) {
            if (!("source-layer" in layer) || layer["source-layer"] !== "water")
              continue;
            if (layer.type !== "fill" && layer.type !== "line") continue;
            const id = `areas-${layer.id}`;
            map.addLayer({ ...layer, id });
            water.push(id);
          }
          // Points of their own: a label on the polygons would repeat in every tile.
          map.addSource("area-counts", {
            type: "geojson",
            data: {
              type: "FeatureCollection",
              features: areas
                .filter((a) => a.properties.n)
                .map(({ properties: { country, state, n, at } }) => ({
                  type: "Feature",
                  geometry: { type: "Point", coordinates: at },
                  properties: { country, state, n, text: shortCount(n!) },
                })),
            },
          });
          map.addLayer({
            id: "areas-count",
            type: "symbol",
            source: "area-counts",
            layout: {
              "text-field": ["get", "text"],
              // A font the Amazon Location style serves.
              "text-font": ["Amazon Ember Bold,Noto Sans Bold"],
              "text-size": 12,
              // Where labels would collide, the larger count wins until zoomed in.
              "symbol-sort-key": ["-", ["get", "n"]],
            },
            paint: {
              "text-color": dark ? "#fff" : "#1a1a1a",
              "text-halo-color": dark ? "#000" : "#fff",
              "text-halo-width": 1.5,
            },
          });

          map.on("click", "areas-fill", (e) => {
            const feature = e.features?.[0];
            // The clicked feature is clipped to its tile; measure the fetched one.
            const area = areas![feature?.id as number];
            if (!area) return;
            const { country, state, n } = area.properties;
            const { lng, lat } = e.lngLat;
            map.fitBounds(polygonBounds(area, lng, lat), {
              padding: 24,
              maxZoom: 6,
            });
            popup
              .setLngLat(e.lngLat)
              .setText(
                labels.areaCount
                  .replace("{name}", area.properties[locale])
                  .replace("{n}", n!.toLocaleString()),
              )
              .addTo(map);
            const hasStates = areas!.some(
              (a) => a.properties.state && a.properties.country === country,
            );
            if (!state) showStates(hasStates ? country : null);
          });
          map.on("mouseenter", "areas-fill", () => {
            map.getCanvas().style.cursor = "pointer";
          });
          map.on("mouseleave", "areas-fill", () => {
            map.getCanvas().style.cursor = "";
          });
        };

        // Falls back to the pins when the shapes cannot load; pressing again retries.
        const setHeat = async (wanted: boolean) => {
          const show = (heat: boolean) => {
            button.setAttribute("aria-pressed", String(!heat));
            map.getContainer().classList.toggle("is-heat", heat);
          };
          show(wanted);
          if (!areas) {
            if (!wanted) return;
            button.disabled = true;
            try {
              await load();
            } catch {
              show(false);
              if (status.current)
                status.current.textContent = labels.heatMapError;
              return;
            } finally {
              button.disabled = false;
            }
            if (!areas) return;
          }
          on = wanted;
          for (const id of [...layers, ...water])
            map.setLayoutProperty(id, "visibility", on ? "visible" : "none");
          showStates(null);
          if (!on) popup.remove();
          if (status.current) status.current.textContent = totalText;
        };
        button.addEventListener("click", () => void setHeat(!on));
        void setHeat(true);
      });
    })();
    return () => {
      cancelled = true;
      remove();
    };
  }, [apiKey, region, placesUrl, basePath, locale, eventPins, labels]);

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
