// Rebuilds public/images/map-areas.json, the shapes behind the meetings heat map.
// Data: Natural Earth (public domain). Run: node scripts/build-map-areas.mjs
import { writeFile } from "node:fs/promises";

const base =
  "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/";

async function features(name) {
  const res = await fetch(base + name);
  if (!res.ok) throw new Error(`${name}: ${res.status}`);
  return (await res.json()).features;
}

const round = (c) =>
  typeof c === "number" ? Math.round(c * 100) / 100 : c.map(round);

// "at" is Natural Earth's own point for the name, where the count is drawn.
const area = ({ geometry }, country, state, en, es, at) => ({
  type: "Feature",
  properties: { country, state, en, es, at: round(at) },
  geometry: { type: geometry.type, coordinates: round(geometry.coordinates) },
});

const [countries, states] = await Promise.all([
  features("ne_50m_admin_0_countries.geojson"),
  features("ne_50m_admin_1_states_provinces.geojson"),
]);

const out = {
  type: "FeatureCollection",
  features: [
    ...countries.map((f) => {
      const p = f.properties;
      const at = [p.LABEL_X, p.LABEL_Y];
      return area(f, p.ADM0_A3, false, p.NAME_EN, p.NAME_ES, at);
    }),
    ...states.map((f) => {
      const p = f.properties;
      const at = [p.longitude, p.latitude];
      const en = p.name_en || p.name;
      return area(f, p.adm0_a3, true, en, p.name_es || p.name, at);
    }),
  ],
};

await writeFile(
  new URL("../public/images/map-areas.json", import.meta.url),
  JSON.stringify(out),
);
