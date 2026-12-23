import { useEffect, useRef } from "react";
import "maplibre-gl/dist/maplibre-gl.css";
// The map draws in a background worker; the bundler needs to be told where its file is.
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import type { GeoJSONSource, Map as MapLibreMap, Popup } from "maplibre-gl";
import {
  addEventLayer,
  eventFeatures,
  eventLinks,
} from "../lib/event-marker.ts";

export interface ActivityMapPoint {
  id: string;
  name: string;
  detail: string;
  /** The number in a world-view city pin. */
  count?: number;
  lng: number;
  lat: number;
  href: string;
  /** Drawn as a diamond event pin, outside the round pins and their clusters. */
  event?: boolean;
}

interface Props {
  apiKey: string;
  region: string;
  mode: "world" | "city";
  center: [number, number];
  zoom: number;
  points: ActivityMapPoint[];
  labels: { map: string; details: string };
}

const BOLD_FONT = ["Amazon Ember Bold,Noto Sans Bold"];

/** True when the page is dark: the visitor chose dark, or the system is dark and they did not choose light. */
function pageIsDark(): boolean {
  const chosen = document.documentElement.dataset.theme;
  if (chosen) return chosen === "dark";
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function themeColor(name: string, fallback: string): string {
  return (
    getComputedStyle(document.documentElement)
      .getPropertyValue(`--${name}`)
      .trim() || fallback
  );
}

/** How much larger the page's text is than 16px (phones, the device setting, or the Display menu). */
function textScale(): number {
  const px = parseFloat(getComputedStyle(document.documentElement).fontSize);
  return Math.min(Math.max(px / 16, 1), 1.6);
}

function pointOf(feature: { geometry: unknown }): [number, number] {
  return (feature.geometry as { coordinates: [number, number] }).coordinates;
}

export default function ActivityMap({
  apiKey,
  region,
  mode,
  center,
  zoom,
  points,
  labels,
}: Props) {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const focusedRef = useRef<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    let popup: Popup | null = null;

    // When following the system, switch the map (and the page) as soon as the system changes.
    const scheme = window.matchMedia("(prefers-color-scheme: dark)");
    const onSchemeChange = () => {
      if (!document.documentElement.dataset.theme) window.location.reload();
    };
    scheme.addEventListener("change", onSchemeChange);

    (async () => {
      const maplibre = await import("maplibre-gl");
      maplibre.setWorkerUrl(workerUrl);
      if (cancelled || !container.current) return;

      const dark = pageIsDark();
      const ring = themeColor("map-ring", "#ffffff");
      const scale = textScale();
      const map = new maplibre.Map({
        container: container.current,
        style: `https://maps.geo.${region}.amazonaws.com/v2/styles/Standard/descriptor?key=${apiKey}&poi-density=VerySparse&color-scheme=${dark ? "Dark" : "Light"}`,
        center,
        zoom,
        cooperativeGestures: true,
        attributionControl: { compact: true },
      });
      mapRef.current = map;
      map.addControl(
        new maplibre.NavigationControl({ showCompass: false }),
        "top-right",
      );

      map.on("load", () => {
        map.setProjection({ type: "mercator" });
        map.addSource("activities", {
          type: "geojson",
          cluster: mode === "city",
          clusterRadius: 45,
          clusterMaxZoom: 13,
          data: { type: "FeatureCollection", features: [] },
        });

        if (mode === "world") {
          // Each city is one HTML marker, so its circle, number and name always move and stack together.
          const green = themeColor("map-cluster", "#1d7a1d");
          const navy = themeColor("navy", "#0d2f6b");
          const halo = themeColor("bg", "#f6faff");
          const size = Math.round(44 * scale);
          // Busier cities are drawn last and on a higher layer, so they sit in front of overlapping circles.
          const ordered = [...points].sort(
            (a, b) => (a.count ?? 0) - (b.count ?? 0),
          );
          const ranks = new Map(
            [...new Set(ordered.map((p) => p.count ?? 0))]
              .sort((a, b) => a - b)
              .map((count, index) => [count, index + 1]),
          );
          for (const p of ordered) {
            const el = document.createElement("a");
            el.href = p.href;
            el.setAttribute("aria-label", `${p.name}, ${p.detail}`);
            el.style.cssText =
              "display:flex;flex-direction:column;align-items:center;text-decoration:none;cursor:pointer;";
            el.style.zIndex = String(ranks.get(p.count ?? 0) ?? 1);
            const circle = document.createElement("span");
            circle.textContent = String(p.count ?? "");
            circle.style.cssText = `display:flex;align-items:center;justify-content:center;width:${size}px;height:${size}px;border-radius:50%;background:${green};color:#fff;border:3px solid ${ring};font:700 ${13 * scale}px sans-serif;box-sizing:border-box;`;
            const name = document.createElement("span");
            name.textContent = p.name;
            name.style.cssText = `font:700 ${14 * scale}px sans-serif;color:${navy};text-shadow:-1px -1px 0 ${halo},1px -1px 0 ${halo},-1px 1px 0 ${halo},1px 1px 0 ${halo};white-space:nowrap;margin-top:2px;`;
            el.append(circle, name);
            new maplibre.Marker({ element: el, anchor: "top" })
              .setLngLat([p.lng, p.lat])
              .addTo(map);
          }
        } else {
          // City mode: show clusters when zoomed out
          map.addLayer({
            id: "clusters",
            type: "circle",
            source: "activities",
            filter: ["has", "point_count"],
            paint: {
              "circle-color": themeColor("map-cluster", "#1d7a1d"),
              "circle-radius": [
                "step",
                ["get", "point_count"],
                18 * scale,
                5,
                22 * scale,
                15,
                28 * scale,
              ],
              "circle-stroke-width": 3,
              "circle-stroke-color": ring,
            },
          });
          map.addLayer({
            id: "cluster-count",
            type: "symbol",
            source: "activities",
            filter: ["has", "point_count"],
            layout: {
              "text-field": ["get", "point_count_abbreviated"],
              "text-font": BOLD_FONT,
              "text-size": 13 * scale,
            },
            paint: { "text-color": "#ffffff" },
          });
          map.addLayer({
            id: "activity-points",
            type: "circle",
            source: "activities",
            filter: [
              "all",
              ["!", ["has", "point_count"]],
              ["!", ["has", "event"]],
            ],
            paint: {
              "circle-color": [
                "case",
                ["==", ["get", "id"], ["literal", focusedRef.current ?? ""]],
                themeColor("help", "#c23b1e"), // Focused pin: colorblind-friendly orange-red
                themeColor("map-point", "#2a9d2a"), // Default: green
              ],
              "circle-radius": [
                "case",
                ["==", ["get", "id"], ["literal", focusedRef.current ?? ""]],
                14 * scale, // Focused: larger
                10 * scale, // Default
              ],
              "circle-stroke-width": 3,
              "circle-stroke-color": ring,
            },
          });
          map.addLayer({
            id: "activity-symbol",
            type: "symbol",
            source: "activities",
            filter: [
              "all",
              ["!", ["has", "point_count"]],
              ["!", ["has", "event"]],
            ],
            layout: {
              "text-field": "•",
              "text-font": BOLD_FONT,
              "text-size": 16 * scale,
            },
            paint: { "text-color": "#ffffff" },
          });
          addEventLayer(map, "activities", scale, themeColor);
          map.on("click", "event-points", (e) => {
            const feature = e.features?.[0];
            if (!feature) return;
            const box = document.createElement("div");
            box.className = "map-popup";
            box.append(
              ...eventLinks(JSON.parse(feature.properties.items as string)),
            );
            popup?.remove();
            popup = new maplibre.Popup({ offset: 16, maxWidth: "260px" })
              .setLngLat(pointOf(feature))
              .setDOMContent(box)
              .addTo(map);
          });
          // Numbers go on top of every circle, so a pin never covers a cluster's count.
          map.moveLayer("cluster-count");
        }

        (map.getSource("activities") as GeoJSONSource).setData({
          type: "FeatureCollection",
          features: [
            ...points
              .filter((p) => !p.event)
              .map((p) => ({
                type: "Feature" as const,
                geometry: {
                  type: "Point" as const,
                  coordinates: [p.lng, p.lat],
                },
                properties: {
                  id: p.id,
                  name: p.name,
                  detail: p.detail,
                  href: p.href,
                  count: p.count == null ? "" : String(p.count),
                },
              })),
            ...eventFeatures(points.filter((p) => p.event)),
          ],
        });

        if (points.length > 1) {
          const bounds = new maplibre.LngLatBounds();
          points.forEach((p) => bounds.extend([p.lng, p.lat]));
          map.fitBounds(bounds, {
            padding: mode === "world" ? 50 : 60,
            maxZoom: mode === "world" ? 3 : 13,
            duration: 0,
          });
        }

        // Handle cluster clicks: zoom in on cluster (both world and city mode)
        map.on("click", "clusters", (e) => {
          const feature = e.features?.[0];
          if (!feature?.properties?.cluster_id) return;
          const clusterId = feature.properties.cluster_id;
          const source = map.getSource("activities") as GeoJSONSource;
          const { geometry } = feature;
          if (geometry.type !== "Point") return;
          const [lng = 0, lat = 0] = geometry.coordinates;
          Promise.resolve(source.getClusterExpansionZoom(clusterId))
            .then((zoom: number) => {
              map.easeTo({ center: [lng, lat], zoom, duration: 500 });
            })
            .catch(() => {});
        });

        const layer = mode === "world" ? "city-points" : "activity-points";

        if (mode === "city")
          map.on("click", layer, (e) => {
            const feature = e.features?.[0];
            if (!feature) return;
            const props = feature.properties as {
              name: string;
              detail: string;
              href: string;
            };

            // Built from text nodes, so names can never inject markup.
            const box = document.createElement("div");
            box.className = "map-popup";
            const title = document.createElement("strong");
            title.textContent = props.name;
            const detail = document.createElement("div");
            detail.textContent = props.detail;
            const link = document.createElement("a");
            link.href = props.href;
            link.textContent = labels.details;
            box.append(title, detail, link);

            popup?.remove();
            popup = new maplibre.Popup({ offset: 12, maxWidth: "260px" })
              .setLngLat(pointOf(feature))
              .setDOMContent(box)
              .addTo(map);
          });

        for (const name of [mode === "city" ? layer : null]) {
          if (!name) continue;
          map.on(
            "mouseenter",
            name,
            () => (map.getCanvas().style.cursor = "pointer"),
          );
          map.on("mouseleave", name, () => (map.getCanvas().style.cursor = ""));
        }
      });
    })();

    return () => {
      scheme.removeEventListener("change", onSchemeChange);
      cancelled = true;
      popup?.remove();
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, [apiKey, region, mode, center, zoom, points, labels.details]);

  // Listen for card clicks to pan map to that pin
  useEffect(() => {
    // Use a wrapper that always has access to current mapRef and focusedRef
    const handleFocusActivity = (
      event: Event & { detail?: { id: string; lat: number; lng: number } },
    ) => {
      const { id, lat, lng } = (event as CustomEvent).detail || {};
      if (lat === undefined || lng === undefined || !mapRef.current || !id)
        return;

      // Store the focused pin ID
      focusedRef.current = id;

      // Update the layer paint to highlight this pin
      if (mapRef.current.getLayer("activity-points")) {
        mapRef.current.setPaintProperty("activity-points", "circle-color", [
          "case",
          ["==", ["get", "id"], ["literal", id]],
          themeColor("help", "#c23b1e"), // Focused: colorblind-friendly orange-red
          themeColor("map-point", "#2a9d2a"), // Default: green
        ]);
        mapRef.current.setPaintProperty("activity-points", "circle-radius", [
          "case",
          ["==", ["get", "id"], ["literal", id]],
          14 * textScale(), // Focused: larger
          10 * textScale(), // Default
        ]);
      } else if (mapRef.current.getLayer("city-points")) {
        // World view - highlight city
        mapRef.current.setPaintProperty("city-points", "circle-color", [
          "case",
          ["==", ["get", "id"], ["literal", id]],
          themeColor("help", "#c23b1e"), // Focused: colorblind-friendly orange-red
          themeColor("map-cluster", "#1d7a1d"),
        ]);
      }

      // Smoothly pan to the activity
      mapRef.current.flyTo({
        center: [lng, lat],
        zoom: 15,
        duration: 1000,
      });
    };

    // Attach listener immediately (map might not be ready yet, but that's ok)
    document.addEventListener(
      "focus-activity",
      handleFocusActivity as EventListener,
      true,
    );

    const handleFit = (event: CustomEvent<{ points: [number, number][] }>) => {
      const map = mapRef.current;
      const pts = event.detail?.points ?? [];
      if (!map || pts.length === 0) return;
      let [minX, minY, maxX, maxY] = [180, 90, -180, -90];
      for (const [x, y] of pts) {
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
      }
      map.fitBounds(
        [
          [minX, minY],
          [maxX, maxY],
        ],
        { padding: 60, maxZoom: 14, duration: 800 },
      );
    };
    document.addEventListener("fit-activities", handleFit as EventListener);

    return () => {
      document.removeEventListener(
        "fit-activities",
        handleFit as EventListener,
      );
      document.removeEventListener(
        "focus-activity",
        handleFocusActivity as EventListener,
        true,
      );
    };
  }, []);

  return (
    <div
      className={`activity-map ${mode === "world" ? "is-world" : "is-city"}`}
    >
      <div
        ref={container}
        className="meeting-map-canvas activity-map-canvas"
        role="region"
        aria-label={labels.map}
      />
    </div>
  );
}
