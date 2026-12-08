import { useEffect, useRef, useState } from "react";
import "maplibre-gl/dist/maplibre-gl.css";
// The map draws in a background worker; the bundler needs to be told where its file is.
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import type { GeoJSONSource, Map as MapLibreMap, Popup } from "maplibre-gl";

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
  /** Where "search this area" goes; latitude, longitude and radius are added. */
  searchPath: string;
  radii: number[];
  labels: { map: string; searchHere: string; details: string };
}

const BOLD_FONT = ["Amazon Ember Bold,Noto Sans Bold"];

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
  searchPath,
  radii,
  labels,
}: Props) {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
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
      const map = new maplibre.Map({
        container: container.current,
        style: `https://maps.geo.${region}.amazonaws.com/v2/styles/Standard/descriptor?key=${apiKey}&poi-density=VerySparse`,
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
            "circle-color": "#1d7a1d",
            "circle-radius": [
              "step",
              ["get", "point_count"],
              16,
              10,
              20,
              50,
              26,
            ],
            "circle-stroke-width": 3,
            "circle-stroke-color": "#ffffff",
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
            "text-size": 13,
          },
          paint: { "text-color": "#ffffff" },
        });
        map.addLayer({
          id: "meeting-points",
          type: "circle",
          source: "meetings",
          filter: ["!", ["has", "point_count"]],
          paint: {
            "circle-color": "#2a9d2a",
            "circle-radius": 8,
            "circle-stroke-width": 2.5,
            "circle-stroke-color": "#ffffff",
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
              "circle-color": "#1e78d2",
              "circle-radius": 8,
              "circle-stroke-width": 3,
              "circle-stroke-color": "#ffffff",
            },
          });
        }

        pointsRequest.then((points) => {
          if (cancelled || mapRef.current !== map) return;
          (map.getSource("meetings") as GeoJSONSource).setData({
            type: "FeatureCollection",
            features: points.map((p) => ({
              type: "Feature",
              geometry: { type: "Point", coordinates: [p.lng, p.lat] },
              properties: {
                id: p.id,
                name: p.name,
                when: p.when,
                href: p.href,
              },
            })),
          });

          const bounds = new maplibre.LngLatBounds();
          points.forEach((p) => bounds.extend([p.lng, p.lat]));
          if (center) bounds.extend(center);
          if (points.length > 1)
            map.fitBounds(bounds, { padding: 50, maxZoom: 14, duration: 0 });
          else if (points.length === 1)
            map.jumpTo({ center: [points[0].lng, points[0].lat], zoom: 15 });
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
          });
        });

        map.on("click", "meeting-points", (e) => {
          const feature = e.features?.[0];
          if (!feature) return;
          const props = feature.properties as {
            name: string;
            when: string;
            href: string;
          };

          // Built from text nodes, so meeting names can never inject markup.
          const box = document.createElement("div");
          box.className = "map-popup";
          const title = document.createElement("strong");
          title.textContent = props.name;
          const when = document.createElement("div");
          when.textContent = props.when;
          const link = document.createElement("a");
          link.href = props.href;
          link.textContent = labels.details;
          box.append(title, when, link);

          popup?.remove();
          popup = new maplibre.Popup({ offset: 12, maxWidth: "240px" })
            .setLngLat(pointOf(feature))
            .setDOMContent(box)
            .addTo(map);
        });

        for (const layer of ["clusters", "meeting-points"]) {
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

    return () => {
      cancelled = true;
      popup?.remove();
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, [apiKey, region, center, pointsUrl, fixedPoints, labels.details]);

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
