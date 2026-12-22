import type { MeetingPlace } from "../components/MeetingWorldMap.tsx";

type Ring = number[][];
type Polygon = Ring[];
type Box = [[number, number], [number, number]];
type Edge = [number[], number[]];

/** A country, or a state of a large country, from public/images/map-areas.json. */
export interface Area {
  type: "Feature";
  properties: {
    country: string;
    state: boolean;
    en: string;
    es: string;
    /** Where the count is drawn. */
    at: [number, number];
    n?: number;
  };
  geometry:
    | { type: "Polygon"; coordinates: Polygon }
    | { type: "MultiPolygon"; coordinates: Polygon[] };
}

/** How far, in degrees, a place may be outside every outline and still count. */
const NEAR = 0.5;

interface Shape {
  area: Area;
  polygons: { outer: Ring; box: Box; bands: Map<number, Edge[]> }[];
}

function polygonsOf({ geometry }: Area): Polygon[] {
  return geometry.type === "Polygon"
    ? [geometry.coordinates]
    : geometry.coordinates;
}

function boxOf(ring: Ring): Box {
  const box: Box = [
    [Infinity, Infinity],
    [-Infinity, -Infinity],
  ];
  for (const [x, y] of ring) {
    box[0][0] = Math.min(box[0][0], x!);
    box[0][1] = Math.min(box[0][1], y!);
    box[1][0] = Math.max(box[1][0], x!);
    box[1][1] = Math.max(box[1][1], y!);
  }
  return box;
}

function inBox([[w, s], [e, n]]: Box, x: number, y: number, pad = 0): boolean {
  return x >= w - pad && x <= e + pad && y >= s - pad && y <= n + pad;
}

function edgesOf(rings: Polygon): Edge[] {
  return rings.flatMap((ring) =>
    ring.map((point, i): Edge => [point, ring.at(i - 1)!]),
  );
}

/** Edges by each degree of latitude they cross, so a ray cast skips the rest:
 * testing every edge for every place takes seconds. */
function bandsOf(rings: Polygon): Map<number, Edge[]> {
  const bands = new Map<number, Edge[]>();
  for (const edge of edgesOf(rings)) {
    const [[, a], [, b]] = edge as [[number, number], [number, number]];
    const top = Math.floor(Math.max(a, b));
    for (let y = Math.floor(Math.min(a, b)); y <= top; y++)
      if (bands.has(y)) bands.get(y)!.push(edge);
      else bands.set(y, [edge]);
  }
  return bands;
}

/** Ray cast over every ring's edges, so a point in a hole crosses twice and is outside. */
function inside(edges: Edge[], x: number, y: number): boolean {
  let odd = false;
  for (const [[xi, yi], [xj, yj]] of edges as [
    [number, number],
    [number, number],
  ][])
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi)
      odd = !odd;
  return odd;
}

/** The shape holding the point, else the one with the nearest vertex within NEAR. */
function find(shapes: Shape[], x: number, y: number): Shape | undefined {
  for (const shape of shapes)
    for (const { bands, box } of shape.polygons)
      if (inBox(box, x, y) && inside(bands.get(Math.floor(y)) ?? [], x, y))
        return shape;
  let best: Shape | undefined;
  let bestDistance = NEAR * NEAR;
  for (const shape of shapes)
    for (const { outer, box } of shape.polygons) {
      if (!inBox(box, x, y, NEAR)) continue;
      for (const [vx, vy] of outer) {
        const distance = (vx! - x) ** 2 + (vy! - y) ** 2;
        if (distance <= bestDistance) {
          best = shape;
          bestDistance = distance;
        }
      }
    }
  return best;
}

/** Sets properties.n on every area: the meetings inside it. */
export function countAreas(areas: Area[], places: MeetingPlace[]): void {
  const countries: Shape[] = [];
  const states = new Map<string, Shape[]>();
  for (const area of areas) {
    area.properties.n = 0;
    const shape = {
      area,
      polygons: polygonsOf(area).map((rings) => ({
        outer: rings[0]!,
        box: boxOf(rings[0]!),
        bands: bandsOf(rings),
      })),
    };
    const { country, state } = area.properties;
    if (!state) countries.push(shape);
    else if (states.has(country)) states.get(country)!.push(shape);
    else states.set(country, [shape]);
  }
  // Places in one 0.1 degree cell share an answer: searching for every place takes too long.
  const cells = new Map<number, (Area | undefined)[]>();
  for (const [lng, lat, n] of places) {
    const cell = Math.round(lng * 10) * 10_000 + Math.round(lat * 10);
    let hit = cells.get(cell);
    if (!hit) {
      const country = find(countries, lng, lat)?.area;
      const own = country && states.get(country.properties.country);
      hit = [country, own && find(own, lng, lat)?.area];
      cells.set(cell, hit);
    }
    for (const area of hit) if (area) area.properties.n! += n;
  }
}

/** Bounds of the area's polygon holding the point (else the first), so a click
 * on the US mainland does not fit Alaska and Hawaii too. */
export function polygonBounds(area: Area, lng: number, lat: number): Box {
  const polygons = polygonsOf(area);
  const hit = polygons.find((rings) => inside(edgesOf(rings), lng, lat));
  return boxOf((hit ?? polygons[0]!)[0]!);
}
