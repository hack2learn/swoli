import { useEffect, useRef } from "react";
import "maplibre-gl/dist/maplibre-gl.css";
// The map draws in a background worker; the bundler needs to be told where its file is.
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import type { GeoJSONSource, Map as MapLibreMap, Popup, LngLatBounds } from "maplibre-gl";

export interface ActivityMapPoint {
  id: string;
  name: string;
  detail: string;
  /** The number in a world-view city pin. */
  count?: number;
  lng: number;
  lat: number;
  href: string;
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
        map.addSource("activities", {
          type: "geojson",
          data: { type: "FeatureCollection", features: [] },
        });

        if (mode === "world") {
          map.addLayer({
            id: "city-points",
            type: "circle",
            source: "activities",
            paint: {
              "circle-color": themeColor("map-cluster", "#1d7a1d"),
              "circle-radius": 22 * scale,
              "circle-stroke-width": 3,
              "circle-stroke-color": ring,
            },
          });
          map.addLayer({
            id: "city-count",
            type: "symbol",
            source: "activities",
            layout: {
              "text-field": ["get", "count"],
              "text-font": BOLD_FONT,
              "text-size": 13 * scale,
            },
            paint: { "text-color": "#ffffff" },
          });
          map.addLayer({
            id: "city-name",
            type: "symbol",
            source: "activities",
            layout: {
              "text-field": ["get", "name"],
              "text-font": BOLD_FONT,
              "text-size": 14 * scale,
              "text-offset": [0, 2.3],
              "text-anchor": "top",
            },
            paint: {
              "text-color": themeColor("navy", "#0d2f6b"),
              "text-halo-color": themeColor("bg", "#f6faff"),
              "text-halo-width": 2,
            },
          });
        } else {
          map.addLayer({
            id: "activity-points",
            type: "circle",
            source: "activities",
            paint: {
              "circle-color": themeColor("map-point", "#2a9d2a"),
              "circle-radius": 10 * scale,
              "circle-stroke-width": 3,
              "circle-stroke-color": ring,
            },
          });
          map.addLayer({
            id: "activity-symbol",
            type: "symbol",
            source: "activities",
            layout: {
              "text-field": "•",
              "text-font": BOLD_FONT,
              "text-size": 16 * scale,
            },
            paint: { "text-color": "#ffffff" },
          });
        }

        (map.getSource("activities") as GeoJSONSource).setData({
          type: "FeatureCollection",
          features: points.map((p) => ({
            type: "Feature",
            geometry: { type: "Point", coordinates: [p.lng, p.lat] },
            properties: {
              name: p.name,
              detail: p.detail,
              href: p.href,
              count: p.count == null ? "" : String(p.count),
            },
          })),
        });

        if (mode === "city" && points.length > 1) {
          const bounds = new maplibre.LngLatBounds();
          points.forEach((p) => bounds.extend([p.lng, p.lat]));
          map.fitBounds(bounds, { padding: 60, maxZoom: 13, duration: 0 });
        }

        const layer = mode === "world" ? "city-points" : "activity-points";

        map.on("click", layer, (e) => {
          const feature = e.features?.[0];
          if (!feature) return;
          const props = feature.properties as {
            name: string;
            detail: string;
            href: string;
          };

          if (mode === "world") {
            window.location.assign(props.href);
            return;
          }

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

        for (const name of [layer, mode === "world" ? "city-name" : null]) {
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

  // Listen for activity filter changes from geolocation
  useEffect(() => {
    const mapPanel = document.querySelector<HTMLElement>(
      "[data-all-map-points]",
    );
    if (!mapPanel || !mapRef.current) return;

    const handleFilterChange = async (
      event: Event & { detail?: { visibleSlugs: string[] | null } },
    ) => {
      const { visibleSlugs } = (event as CustomEvent).detail || {};
      const source = mapRef.current?.getSource(
        "activities",
      ) as GeoJSONSource | undefined;
      if (!source) return;

      if (!visibleSlugs) {
        // Restore all points
        source.setData({
          type: "FeatureCollection",
          features: points.map((p) => ({
            type: "Feature",
            geometry: { type: "Point", coordinates: [p.lng, p.lat] },
            properties: {
              name: p.name,
              detail: p.detail,
              href: p.href,
              count: p.count == null ? "" : String(p.count),
            },
          })),
        });
        return;
      }

      // Show only visible pins
      const visibleSet = new Set(visibleSlugs);
      const filteredPoints = points.filter((p) => visibleSet.has(p.id));

      source.setData({
        type: "FeatureCollection",
        features: filteredPoints.map((p) => ({
          type: "Feature",
          geometry: { type: "Point", coordinates: [p.lng, p.lat] },
          properties: {
            name: p.name,
            detail: p.detail,
            href: p.href,
            count: p.count == null ? "" : String(p.count),
          },
        })),
      });

      // Zoom to the filtered bounds
      if (mode === "city" && filteredPoints.length > 0) {
        const maplibre = await import("maplibre-gl");
        const bounds = new maplibre.LngLatBounds();
        filteredPoints.forEach((p: ActivityMapPoint) =>
          bounds.extend([p.lng, p.lat]),
        );
        mapRef.current?.fitBounds(bounds, {
          padding: 60,
          maxZoom: 13,
          duration: 300,
        });
      }
    };

    mapPanel.addEventListener(
      "activity-filter-changed",
      handleFilterChange as EventListener,
    );
    return () => {
      mapPanel.removeEventListener(
        "activity-filter-changed",
        handleFilterChange as EventListener,
      );
    };
  }, [mode, points]);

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
