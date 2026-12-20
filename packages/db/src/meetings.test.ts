import { PgDialect } from "drizzle-orm/pg-core";
import { describe, expect, it } from "vitest";
import { buildPlacesSql, buildPointsSql, buildSearchSql } from "./meetings.ts";

const build = (params: Parameters<typeof buildSearchSql>[0]) =>
  new PgDialect().sqlToQuery(buildSearchSql(params));

describe("buildSearchSql", () => {
  it("matches names as literal text, wildcards escaped, in a bound parameter", () => {
    const { sql, params } = build({ name: "50%_off\\" });
    expect(sql).toMatch(/m\.name ILIKE \$\d+/);
    expect(params).toContain("%50\\%\\_off\\\\%");
    expect(sql).not.toContain("50%");
    expect(build({}).sql).not.toContain("ILIKE");
  });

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

  it("filters by language, optionally keeping meetings with no language listed", () => {
    const strict = build({ languages: ["es"] });
    expect(strict.sql).toMatch(/m\.languages && ARRAY\[\$\d+\]::text\[\]/);
    expect(strict.sql).not.toContain("cardinality");

    const lenient = build({
      languages: ["es", "en"],
      includeUnknownLanguage: true,
    });
    expect(lenient.sql).toMatch(
      /\(m\.languages && ARRAY\[\$\d+, \$\d+\]::text\[\] OR cardinality\(m\.languages\) = 0\)/,
    );
  });

  it("can put meetings in the visitor's languages first, most preferred first", () => {
    const { sql, params } = build({
      lat: 1,
      lng: 2,
      radiusKm: 5,
      preferLanguages: ["es", "en"],
    });
    expect(sql).toMatch(
      /ORDER BY COALESCE\(\(SELECT min\(p\.i\) FROM unnest\(ARRAY\[\$\d+, \$\d+\]::text\[\]\) WITH ORDINALITY AS p\(code, i\) WHERE p\.code = ANY\(m\.languages\)\), CASE WHEN cardinality\(m\.languages\) = 0 THEN 1000 ELSE 2000 END\), m\.geo <->/,
    );
    expect(params).toEqual(expect.arrayContaining(["es", "en"]));
    expect(build({ lat: 1, lng: 2, radiusKm: 5 }).sql).not.toContain(
      "ORDINALITY",
    );
  });

  it("pages the results: 25 by default, never more than 100, and a total for the page links", () => {
    const first = build({});
    expect(first.params).toContain(25);
    expect(first.params).toContain(0);
    expect(first.sql).toMatch(/count\(\*\) OVER\(\) AS total/);
    expect(first.sql).toMatch(/LIMIT \$\d+ OFFSET \$\d+/);

    const third = build({ limit: 50, offset: 100 });
    expect(third.params).toEqual(expect.arrayContaining([50, 100]));
    expect(build({ limit: 9999 }).params).toContain(100);
    expect(build({ limit: 0 }).params).toContain(1);
    expect(build({ offset: -5 }).params).toContain(0);
  });

  it("orders ties the same way every time, so pages never repeat or skip a meeting", () => {
    expect(build({ lat: 1, lng: 2, radiusKm: 5 }).sql).toMatch(
      /m\.start_time, m\.id LIMIT/,
    );
    expect(build({}).sql).toMatch(/m\.name, m\.id LIMIT/);
  });
});

describe("buildPointsSql", () => {
  const points = (
    params: Parameters<typeof buildPointsSql>[0],
    limit?: number,
  ) => new PgDialect().sqlToQuery(buildPointsSql(params, limit));

  it("uses the same filters as the list, for in-person meetings with a position", () => {
    const { sql, params } = points({
      lat: 1,
      lng: 2,
      radiusKm: 5,
      formats: ["secular"],
      audience: "recovery",
    });
    expect(sql).toMatch(/ST_DWithin/);
    expect(sql).toMatch(/m\.formats @> ARRAY\[\$\d+\]::text\[\]/);
    expect(sql).toMatch(/f\.audience = \$\d+/);
    expect(sql).toMatch(/m\.geo IS NOT NULL AND m\.venue <> 'online'/);
    expect(sql).toMatch(/ORDER BY m\.geo <->/);
    expect(params).toContain("secular");
  });

  it("works without any filters and caps the number of points", () => {
    expect(points({}).sql).toMatch(
      /WHERE m\.geo IS NOT NULL AND m\.venue <> 'online'/,
    );
    expect(points({}, 99999).params).toContain(5000);
  });

  it("puts a signed-in user's favorites first, before the time order", () => {
    const { sql, params } = build({
      userId: 42,
      now: { weekday: 1, time: "10:00" },
    });
    expect(sql).toMatch(/ORDER BY \(EXISTS \(SELECT 1 FROM meeting_favorites/);
    expect(sql).toMatch(/\) DESC, \(\(m\.weekday/);
    expect(sql).toContain("AS is_favorite");
    expect(params).toContain(42);
  });

  it("has no favorites logic for visitors who are not signed in", () => {
    const { sql } = build({ now: { weekday: 1, time: "10:00" } });
    expect(sql).not.toContain("meeting_favorites");
  });
});

describe("buildPlacesSql", () => {
  it("groups every in-person meeting by place, with filters and no limit", () => {
    const { sql, params } = new PgDialect().sqlToQuery(
      buildPlacesSql({ formats: ["secular"] }),
    );
    expect(sql).toMatch(/GROUP BY 1, 2$/);
    expect(sql).toMatch(/m\.geo IS NOT NULL AND m\.venue <> 'online'/);
    expect(sql).not.toMatch(/LIMIT/);
    expect(params).toContain("secular");
    expect(new PgDialect().sqlToQuery(buildPlacesSql({})).sql).toMatch(
      /WHERE m\.geo IS NOT NULL/,
    );
  });
});
