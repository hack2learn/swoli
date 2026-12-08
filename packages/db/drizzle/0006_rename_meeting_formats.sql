-- Meeting types were renamed: young_people is now youth, and people_of_color and native_american are
-- combined as bipoc. Existing rows are rewritten here (keeping their order, without duplicates) so the
-- filters keep working until the next import writes the new names itself.
UPDATE "meetings" m
SET "formats" = (
  SELECT array_agg(x.f ORDER BY x.ord)
  FROM (
    SELECT n.f, min(n.ord) AS ord
    FROM (
      SELECT
        CASE t.v
          WHEN 'young_people' THEN 'youth'
          WHEN 'people_of_color' THEN 'bipoc'
          WHEN 'native_american' THEN 'bipoc'
          ELSE t.v
        END AS f,
        t.ord
      FROM unnest(m."formats") WITH ORDINALITY AS t(v, ord)
    ) n
    GROUP BY n.f
  ) x
)
WHERE m."formats" && ARRAY['young_people', 'people_of_color', 'native_american'];
