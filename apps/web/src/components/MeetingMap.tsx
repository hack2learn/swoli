import { useEffect, useRef, useState } from "react";
import "maplibre-gl/dist/maplibre-gl.css";
// The map draws in a background worker; the bundler needs to be told where its file is.
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import type { GeoJSONSource, Map as MapLibreMap, Popup } from "maplibre-gl";
import {
  addEventLayer,
  eventFeatures,
  eventLinks,
  focusEventPin,
} from "../lib/event-marker.ts";
import type { ActivityMapPoint } from "./ActivityMap.tsx";

export interface MapPoint {
  id: number;
  name: string;
  lng: number;
  lat: number;
  when: string;
  href: string;
}

interface Props {
  apiKey: string;
  region: string;
  /** The searched place, shown as a blue dot. */
  center: [number, number] | null;
  /** Where the pins come from. They load after the map appears, so the page does not wait for them. */
  pointsUrl?: string;
  /** Pins known in advance (a single meeting), used instead of a URL. */
  points?: MapPoint[];
  /** Meeting marathons, drawn as diamond pins. */
  eventPins?: ActivityMapPoint[];
  /** Where "search this area" goes; latitude, longitude and radius are added. */
  searchPath: string;
  radii: number[];
  labels: { map: string; searchHere: string; details: string };
}

const BOLD_FONT = ["Amazon Ember Bold,Noto Sans Bold"];

/** True when the page is dark: the visitor chose dark, or the system is dark and they did not choose light. */
function pageIsDark(): boolean {
  const chosen = document.documentElement.dataset.theme;
  if (chosen) return chosen === "dark";
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

/** A theme color from the page's CSS variables, so the pins always match the current theme. */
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

const reducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The coordinates of a clicked point feature. */
function pointOf(feature: { geometry: unknown }): [number, number] {
  return (feature.geometry as { coordinates: [number, number] }).coordinates;
}

function radiusFor(map: MapLibreMap, radii: number[]): number {
  const bounds = map.getBounds();
  const km = bounds.getCenter().distanceTo(bounds.getNorthEast()) / 1000;
  return radii.find((r) => r >= km) ?? radii[radii.length - 1];
}

export default function MeetingMap({
  apiKey,
  region,
  center,
  pointsUrl,
  points: fixedPoints,
  eventPins,
  searchPath,
  radii,
  labels,
}: Props) {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const focusedRef = useRef<number | string | null>(null);
  const [moved, setMoved] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let popup: Popup | null = null;

    // Start fetching the pins now; the map library loads at the same time.
    const pointsRequest: Promise<MapPoint[]> = pointsUrl
      ? fetch(pointsUrl, { credentials: "same-origin" })
          .then((r) => (r.ok ? r.json() : []))
          .catch(() => [])
      : Promise.resolve(fixedPoints ?? []);

    (async () => {
      const maplibre = await import("maplibre-gl");
      maplibre.setWorkerUrl(workerUrl);
      if (cancelled || !container.current) return;

      const start: [number, number] =
        center ??
        (fixedPoints?.[0] ? [fixedPoints[0].lng, fixedPoints[0].lat] : [0, 20]);
      const dark = pageIsDark();
      const ring = themeColor("map-ring", "#ffffff");
      // The map draws text and circles in pixels, so they are scaled by hand to follow the text size.
      const scale = textScale();
      const map = new maplibre.Map({
        container: container.current,
        style: `https://maps.geo.${region}.amazonaws.com/v2/styles/Standard/descriptor?key=${apiKey}&poi-density=VerySparse&color-scheme=${dark ? "Dark" : "Light"}`,
        center: start,
        zoom: center || fixedPoints?.length ? 10 : 1.5,
        cooperativeGestures: true,
        attributionControl: { compact: true },
      });
      mapRef.current = map;
      map.addControl(
        new maplibre.NavigationControl({ showCompass: false }),
        "top-right",
      );

      map.on("load", () => {
        map.addSource("meetings", {
          type: "geojson",
          cluster: true,
          clusterRadius: 45,
          clusterMaxZoom: 13,
          data: { type: "FeatureCollection", features: [] },
        });

        map.addLayer({
          id: "clusters",
          type: "circle",
          source: "meetings",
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
          source: "meetings",
          filter: ["has", "point_count"],
          layout: {
            "text-field": ["get", "point_count_abbreviated"],
            "text-font": BOLD_FONT,
            "text-size": 13 * scale,
          },
          paint: { "text-color": "#ffffff" },
        });
        map.addLayer({
          id: "meeting-points",
          type: "circle",
          source: "meetings",
          filter: [
            "all",
            ["!", ["has", "point_count"]],
            ["!", ["has", "event"]],
          ],
          paint: {
            "circle-color": [
              "case",
              ["==", ["get", "id"], ["literal", focusedRef.current]],
              themeColor("help", "#c23b1e"), // Focused: colorblind-friendly orange-red
              themeColor("map-point", "#2a9d2a"), // Default: green
            ],
            "circle-radius": [
              "case",
              ["==", ["get", "id"], ["literal", focusedRef.current]],
              11 * scale, // Focused: larger
              8 * scale, // Default
            ],
            "circle-stroke-width": 2.5,
            "circle-stroke-color": ring,
          },
        });

        if (center) {
          map.addSource("origin", {
            type: "geojson",
            data: {
              type: "Feature",
              geometry: { type: "Point", coordinates: center },
              properties: {},
            },
          });
          map.addLayer({
            id: "origin",
            type: "circle",
            source: "origin",
            paint: {
              "circle-color": themeColor("map-origin", "#1a6bbf"),
              "circle-radius":
                Number(themeColor("map-origin-size", "8")) * scale,
              "circle-stroke-width": 3,
              "circle-stroke-color": ring,
            },
          });
        }

        addEventLayer(map, "meetings", scale, themeColor);

        pointsRequest.then((points) => {
          if (cancelled || mapRef.current !== map) return;
          (map.getSource("meetings") as GeoJSONSource).setData({
            type: "FeatureCollection",
            features: [
              ...points.map((p) => ({
                type: "Feature" as const,
                geometry: {
                  type: "Point" as const,
                  coordinates: [p.lng, p.lat],
                },
                properties: {
                  id: p.id,
                  name: p.name,
                  when: p.when,
                  href: p.href,
                },
              })),
              ...eventFeatures(eventPins ?? []),
            ],
          });

          const shown = [...points, ...(eventPins ?? [])];
          const bounds = new maplibre.LngLatBounds();
          shown.forEach((p) => bounds.extend([p.lng, p.lat]));
          if (center) bounds.extend(center);
          if (shown.length > 1)
            map.fitBounds(bounds, { padding: 50, maxZoom: 14, duration: 0 });
          else if (shown.length === 1)
            map.jumpTo({ center: [shown[0].lng, shown[0].lat], zoom: 15 });
        });

        map.on("click", "clusters", async (e) => {
          const feature = e.features?.[0];
          if (!feature) return;
          const source = map.getSource("meetings") as GeoJSONSource;
          const zoom = await source.getClusterExpansionZoom(
            feature.properties.cluster_id,
          );
          map.easeTo({
            center: pointOf(feature),
            zoom,
            duration: reducedMotion() ? 0 : 500,
          });
        });

        const pinLayers = ["meeting-points", "event-points"];
        map.on("click", (e) => {
          // Everything under the pointer: an event can sit on top of a meeting at the same address.
          const features = map.queryRenderedFeatures(e.point, {
            layers: pinLayers,
          });
          if (!features[0]) return;

          // Built from text nodes, so meeting names can never inject markup.
          const box = document.createElement("div");
          box.className = "map-popup";
          for (const feature of features) {
            const props = feature.properties as {
              name: string;
              when: string;
              href: string;
              items?: string;
            };
            if (props.items) {
              box.append(...eventLinks(JSON.parse(props.items)));
              continue;
            }
            const title = document.createElement("strong");
            title.textContent = props.name;
            const when = document.createElement("div");
            when.textContent = props.when;
            const link = document.createElement("a");
            link.href = props.href;
            link.textContent = labels.details;
            box.append(title, when, link);
          }

          popup?.remove();
          popup = new maplibre.Popup({ offset: 12, maxWidth: "240px" })
            .setLngLat(pointOf(features[0]))
            .setDOMContent(box)
            .addTo(map);
        });

        for (const layer of ["clusters", ...pinLayers]) {
          map.on(
            "mouseenter",
            layer,
            () => (map.getCanvas().style.cursor = "pointer"),
          );
          map.on(
            "mouseleave",
            layer,
            () => (map.getCanvas().style.cursor = ""),
          );
        }
      });

      // Only show "search this area" after the visitor moves the map themselves.
      map.on("moveend", (e) => {
        if ((e as { originalEvent?: unknown }).originalEvent) setMoved(true);
      });
    })();

    // When following the system, switch the map (and the page) as soon as the system changes.
    const scheme = window.matchMedia("(prefers-color-scheme: dark)");
    const onSchemeChange = () => {
      if (!document.documentElement.dataset.theme) window.location.reload();
    };
    scheme.addEventListener("change", onSchemeChange);

    return () => {
      scheme.removeEventListener("change", onSchemeChange);
      cancelled = true;
      popup?.remove();
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, [
    apiKey,
    region,
    center,
    pointsUrl,
    fixedPoints,
    eventPins,
    labels.details,
  ]);

  // Listen for card clicks to pan map to that meeting
  useEffect(() => {
    // Use a wrapper that always has access to current mapRef and focusedRef
    const handleFocusMeeting = (
      event: Event & {
        detail?: { id: number | string; lat: number; lng: number };
      },
    ) => {
      const { id, lat, lng } = (event as CustomEvent).detail || {};
      if (
        lat === undefined ||
        lng === undefined ||
        !mapRef.current ||
        id === undefined
      )
        return;

      // Store the focused pin ID
      focusedRef.current = id;

      // Update the layer paint to highlight this pin
      if (mapRef.current.getLayer("meeting-points")) {
        mapRef.current.setPaintProperty("meeting-points", "circle-color", [
          "case",
          ["==", ["get", "id"], ["literal", id]],
          themeColor("help", "#c23b1e"), // Focused: colorblind-friendly orange-red
          themeColor("map-point", "#2a9d2a"), // Default: green
        ]);
        mapRef.current.setPaintProperty("meeting-points", "circle-radius", [
          "case",
          ["==", ["get", "id"], ["literal", id]],
          11 * textScale(), // Focused: larger
          8 * textScale(), // Default
        ]);
      }

      focusEventPin(mapRef.current, String(id));

      // Smoothly pan to the meeting
      mapRef.current.flyTo({
        center: [lng, lat],
        zoom: 15,
        duration: reducedMotion() ? 0 : 1000,
      });
    };

    // Attach listener on document with capture mode for better reliability
    document.addEventListener(
      "focus-meeting",
      handleFocusMeeting as EventListener,
      true,
    );
    return () => {
      document.removeEventListener(
        "focus-meeting",
        handleFocusMeeting as EventListener,
        true,
      );
    };
  }, []);

  function searchHere() {
    const map = mapRef.current;
    if (!map) return;
    const c = map.getCenter();
    const params = new URLSearchParams(searchPath.split("?")[1] ?? "");
    params.delete("q");
    params.set("lat", c.lat.toFixed(2));
    params.set("lng", c.lng.toFixed(2));
    params.set("r", String(radiusFor(map, radii)));
    window.location.assign(`${searchPath.split("?")[0]}?${params.toString()}`);
  }

  return (
    <div className="meeting-map">
      <div
        ref={container}
        className="meeting-map-canvas"
        role="region"
        aria-label={labels.map}
      />
      {moved && (
        <button type="button" className="search-here" onClick={searchHere}>
          {labels.searchHere}
        </button>
      )}
    </div>
  );
}
