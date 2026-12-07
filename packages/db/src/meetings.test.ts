import { PgDialect } from "drizzle-orm/pg-core";
import { describe, expect, it } from "vitest";
import { buildSearchSql } from "./meetings.ts";

const build = (params: Parameters<typeof buildSearchSql>[0]) =>
  new PgDialect().sqlToQuery(buildSearchSql(params));

describe("buildSearchSql", () => {
  it("sends lists as real arrays with one parameter per value", () => {
    const { sql, params } = build({
      lat: 52.52,
      lng: 13.38,
      radiusKm: 10,
      days: [1, 3],
      venues: ["in_person", "hybrid"],
      formats: ["open", "wheelchair"],
    });
    expect(sql).toMatch(
      /m\.weekday = ANY\(ARRAY\[\$\d+, \$\d+\]::smallint\[\]\)/,
    );
    expect(sql).toMatch(/m\.venue = ANY\(ARRAY\[\$\d+, \$\d+\]::text\[\]\)/);
    expect(sql).toMatch(/m\.formats @> ARRAY\[\$\d+, \$\d+\]::text\[\]/);
    expect(params).toEqual(
      expect.arrayContaining([
        1,
        3,
        "in_person",
        "hybrid",
        "open",
        "wheelchair",
      ]),
    );
  });

  it("never puts user values into the query text", () => {
    const { sql } = build({
      lat: 1,
      lng: 2,
      radiusKm: 5,
      formats: ["open"],
      addiction: "x'; DROP TABLE meetings;--",
    });
    expect(sql).not.toContain("DROP TABLE");
    expect(sql).not.toContain("open'");
  });

  it("orders by distance when searching around a point", () => {
    expect(build({ lat: 1, lng: 2, radiusKm: 5 }).sql).toMatch(
      /ORDER BY m\.geo <->/,
    );
  });

  it("ignores place for online-only searches", () => {
    const { sql } = build({ lat: 1, lng: 2, radiusKm: 5, venues: ["online"] });
    expect(sql).not.toContain("ST_DWithin");
    expect(sql).not.toContain("distance_m");
    expect(sql).toMatch(/ORDER BY m\.weekday/);
  });

  it("limits the number of results", () => {
    expect(build({ limit: 9999 }).params).toContain(300);
    expect(build({ limit: 0 }).params).toContain(1);
  });
});
