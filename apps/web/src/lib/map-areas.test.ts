import { describe, expect, it } from "vitest";
import { countAreas, polygonBounds, type Area } from "./map-areas.ts";

const square = (x: number, y: number, size: number) => [
  [x, y],
  [x + size, y],
  [x + size, y + size],
  [x, y + size],
  [x, y],
];

const area = (
  country: string,
  state: boolean,
  geometry: Area["geometry"],
): Area => ({
  type: "Feature",
  properties: { country, state, en: country, es: country, at: [0, 0] },
  geometry,
});

const polygon = (...rings: number[][][]): Area["geometry"] => ({
  type: "Polygon",
  coordinates: rings,
});

describe("countAreas", () => {
  const count = (areas: Area[], lng: number, lat: number) => {
    countAreas(areas, [[lng, lat, 3, 1]]);
    return areas.map((a) => a.properties.n);
  };
  const holed = () => [
    area("A", false, polygon(square(0, 0, 10), square(4, 4, 2))),
  ];

  it("counts a place inside, not one in a hole", () => {
    expect(count(holed(), 1, 1)).toEqual([3]);
    expect(count(holed(), 5, 5)).toEqual([0]);
  });

  it("gives a place just offshore to the nearest country", () => {
    expect(count(holed(), -0.3, 0)).toEqual([3]);
    expect(count(holed(), -0.6, 0)).toEqual([0]);
  });

  it("counts the state and the country, and resets old counts", () => {
    const areas = [
      area("A", false, polygon(square(0, 0, 10))),
      area("A", true, polygon(square(0, 0, 5))),
      area("A", true, polygon(square(5, 0, 5))),
      area("B", false, polygon(square(20, 0, 5))),
    ];
    expect(count(areas, 7, 1)).toEqual([3, 0, 3, 0]);
    expect(count(areas, 21, 1)).toEqual([0, 0, 0, 3]);
  });
});

describe("polygonBounds", () => {
  const islands = area("A", false, {
    type: "MultiPolygon",
    coordinates: [[square(0, 0, 2)], [square(10, 10, 4)]],
  });

  it("bounds only the polygon under the point, else the first", () => {
    expect(polygonBounds(islands, 11, 11)).toEqual([
      [10, 10],
      [14, 14],
    ]);
    expect(polygonBounds(islands, 50, 50)).toEqual([
      [0, 0],
      [2, 2],
    ]);
  });
});
