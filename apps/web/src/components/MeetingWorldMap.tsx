import { useEffect, useRef } from "react";
import "maplibre-gl/dist/maplibre-gl.css";
// The map draws in a background worker; the bundler needs to be told where its file is.
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import type { Map as MapLibreMap, Popup } from "maplibre-gl";

export interface MeetingWorldMapPoint {
  id: string;
  name: string;
  detail: string;
  lng: number;
  lat: number;
  href: string;
}

interface Props {
  apiKey: string;
  region: string;
  points: MeetingWorldMapPoint[];
  labels: { map: string; details: string };
}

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

export default function MeetingWorldMap({
  apiKey,
  region,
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
        center: [0, 20],
        zoom: 1.5,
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
        map.addSource("meetings", {
          type: "geojson",
          data: { type: "FeatureCollection", features: [] },
        });

        // Create individual HTML markers for each meeting
        const navy = themeColor("navy", "#0d2f6b");
        const size = Math.round(32 * scale);

        for (const point of points) {
          const el = document.createElement("a");
          el.href = point.href;
          el.title = point.detail;
          el.style.width = `${size}px`;
          el.style.height = `${size}px`;
          el.style.backgroundColor = navy;
          el.style.borderRadius = "50%";
          el.style.border = `2px solid ${ring}`;
          el.style.display = "flex";
          el.style.alignItems = "center";
          el.style.justifyContent = "center";
          el.style.cursor = "pointer";
          el.style.fontSize = `${Math.round(14 * scale)}px`;
          el.style.fontWeight = "bold";
          el.style.color = ring;
          el.style.transition = "transform 0.2s";
          el.style.textDecoration = "none";
          el.textContent = "●";

          el.addEventListener("mouseenter", () => {
            el.style.transform = "scale(1.3)";
            el.style.zIndex = "1000";
          });
          el.addEventListener("mouseleave", () => {
            el.style.transform = "scale(1)";
          });

          new maplibre.Marker({ element: el })
            .setLngLat([point.lng, point.lat])
            .addTo(map);

          el.addEventListener("click", (e) => {
            e.preventDefault();
            focusedRef.current = point.id;
            if (popup) popup.remove();
            const popupEl = document.createElement("div");
            popupEl.style.padding = "8px";
            popupEl.style.fontSize = `${Math.round(14 * scale)}px`;
            popupEl.innerHTML = `<strong>${point.name}</strong><br/>${point.detail}`;
            popup = new maplibre.Popup({ offset: 25 })
              .setDOMContent(popupEl)
              .setLngLat([point.lng, point.lat])
              .addTo(map);
          });
        }
      });

      return () => {
        cancelled = true;
        scheme.removeEventListener("change", onSchemeChange);
        if (map) map.remove();
      };
    })();
  }, [apiKey, region, points]);

  return (
    <div
      ref={container}
      style={{
        width: "100%",
        height: "400px",
        borderRadius: "8px",
        overflow: "hidden",
      }}
      role="region"
      aria-label={labels.map}
    />
  );
}
