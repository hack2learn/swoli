import { beforeEach, describe, expect, it, vi } from "vitest";
import type { HealthTopicRow } from "../store.ts";

const upserted: HealthTopicRow[][] = [];
let latest: { xml: string; date: string } = { xml: "", date: "2026-12-08" };

vi.mock("../store.ts", () => ({
  upsertHealthTopics: async (rows: HealthTopicRow[]) => {
    upserted.push(rows);
  },
}));
vi.mock("./client.ts", async (original) => ({
  ...(await original<typeof import("./client.ts")>()),
  fetchLatestTopics: async () => latest,
}));

const { buildRows, importMedlinePlus } = await import("./import.ts");
const { topicFileDates } = await import("./client.ts");
const { decodeXml, indexTopics, readTopic } = await import("./parse.ts");

const enc = (html: string) =>
  html.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function topic(o: {
  id: number;
  language: string;
  title?: string;
  url?: string;
  mapped?: number;
  summary?: string;
  also?: string[];
}): string {
  return `<health-topic meta-desc="x" title="${o.title ?? "A topic"}" url="${o.url ?? `https://medlineplus.gov/t${o.id}.html`}" id="${o.id}" language="${o.language}" date-created="01/07/2003">
${(o.also ?? []).map((a) => `<also-called>${a}</also-called>`).join("\n")}
<full-summary>${enc(o.summary ?? '<p>Some <a href="https://medlineplus.gov/x.html">health</a> text.</p>')}</full-summary>
<group url="https://medlineplus.gov/g.html" id="8">Group</group>
${o.mapped ? `<language-mapped-topic id="${o.mapped}" url="https://medlineplus.gov/spanish/t.html">Twin</language-mapped-topic>` : ""}
<site title="Elsewhere" url="https://example.org/"><information-category>Overview</information-category></site>
</health-topic>`;
}

const file = (...topics: string[]) =>
  `<?xml version="1.0"?>\n<health-topics total="${topics.length}">\n${topics.join("\n")}\n</health-topics>`;

// Alcohol use disorder: English 120, Spanish 1733.
const pair = (
  en: Parameters<typeof topic>[0] = {
    id: 120,
    language: "English",
    mapped: 1733,
  },
  es: Parameters<typeof topic>[0] = {
    id: 1733,
    language: "Spanish",
    mapped: 120,
  },
) => file(topic(en), topic(es));

beforeEach(() => {
  upserted.length = 0;
});

describe("reading the file", () => {
  it("decodes XML entities, including numeric ones", () => {
    expect(
      decodeXml("&lt;p&gt;Tom &amp; Jerry&#33; &#x26; &quot;x&quot;&lt;/p&gt;"),
    ).toBe('<p>Tom & Jerry! & "x"</p>');
    expect(decodeXml("&bogus; &#99999999999;")).toBe("&bogus; &#99999999999;");
  });

  it("finds a topic by id and reads its parts", () => {
    const xml = file(
      topic({ id: 1, language: "English" }),
      topic({
        id: 120,
        language: "English",
        title: "Alcohol Use Disorder (AUD)",
        mapped: 1733,
        also: ["Alcoholism", "Alcohol &amp; drugs"],
      }),
    );
    const t = readTopic(xml, indexTopics(xml), 120)!;
    expect(t).toMatchObject({
      id: 120,
      language: "English",
      title: "Alcohol Use Disorder (AUD)",
      mappedId: 1733,
    });
    expect(t.alsoCalled).toEqual(["Alcoholism", "Alcohol & drugs"]);
    expect(t.summaryHtml).toContain("<p>Some");
    expect(readTopic(xml, indexTopics(xml), 999)).toBeNull();
  });

  it("does not run one topic into the next", () => {
    const xml = file(
      topic({ id: 1, language: "English", title: "First" }),
      topic({ id: 2, language: "English", title: "Second" }),
    );
    expect(readTopic(xml, indexTopics(xml), 1)!.title).toBe("First");
    expect(readTopic(xml, indexTopics(xml), 1)!.summaryHtml).not.toContain(
      "Second",
    );
  });

  it("lists the dated topic files, newest first, ignoring zips and group files", () => {
    const page = `<a href="/xml/mplus_topics_2026-12-05.xml">a</a><a href="/xml/mplus_topics_compressed_2026-12-08.zip">z</a>
      <a href="/xml/mplus_topic_groups_2026-12-08.xml">g</a><a href="/xml/mplus_topics_2026-12-08.xml">b</a><a href="/xml/mplus_topics_2026-12-08.xml">dup</a>`;
    expect(topicFileDates(page)).toEqual(["2026-12-08", "2026-12-05"]);
    expect(topicFileDates("nothing here")).toEqual([]);
  });
});

describe("buildRows", () => {
  it("stores both languages of a topic it can use", () => {
    const { rows, problems } = buildRows(pair(), "2026-12-08");
    expect(
      rows
        .filter((r) => r.slug === "alcohol-use-disorder")
        .map((r) => r.language)
        .sort(),
    ).toEqual(["en", "es"]);
    expect(rows[0]).toMatchObject({
      sourceDate: "2026-12-08",
      slug: "alcohol-use-disorder",
    });
    // The other topics in our list are not in this small file.
    expect(problems.length).toBeGreaterThan(20);
    expect(problems[0]).toContain("not in the file");
  });

  it("cleans the summary before storing it", () => {
    const evil =
      '<h3>Title</h3><p onclick="x()">Hi <script>steal()</script><a href="javascript:alert(1)">bad</a> <a href="https://medlineplus.gov/ok.html">ok</a></p>';
    const { rows } = buildRows(
      pair({ id: 120, language: "English", mapped: 1733, summary: evil }),
      "2026-12-08",
    );
    const en = rows.find((r) => r.language === "en")!;
    expect(en.summaryHtml).toBe(
      '<h2>Title</h2><p>Hi bad <a href="https://medlineplus.gov/ok.html" rel="noopener noreferrer">ok</a></p>',
    );
  });

  it("skips a topic whose Spanish twin has changed", () => {
    const { rows, problems } = buildRows(
      pair({ id: 120, language: "English", mapped: 5555 }),
      "2026-12-08",
    );
    expect(rows.find((r) => r.slug === "alcohol-use-disorder")).toBeUndefined();
    expect(problems).toContain(
      "alcohol-use-disorder: the Spanish twin is now 5555",
    );
  });

  it("skips a topic with the wrong language, an outside address, or no text", () => {
    const wrongLanguage = buildRows(
      pair({ id: 120, language: "Spanish", mapped: 1733 }),
      "d",
    );
    expect(wrongLanguage.problems).toContain(
      "alcohol-use-disorder: wrong language",
    );

    const outside = buildRows(
      pair({
        id: 120,
        language: "English",
        mapped: 1733,
        url: "https://evil.example/x",
      }),
      "d",
    );
    expect(
      outside.rows.find((r) => r.slug === "alcohol-use-disorder"),
    ).toBeUndefined();
    expect(outside.problems).toContain("alcohol-use-disorder (en): incomplete");

    const empty = buildRows(
      pair({
        id: 120,
        language: "English",
        mapped: 1733,
        summary: "<script>x</script>",
      }),
      "d",
    );
    expect(
      empty.rows.find((r) => r.slug === "alcohol-use-disorder"),
    ).toBeUndefined();
  });

  it("never stores half a pair", () => {
    const { rows } = buildRows(
      pair(undefined, {
        id: 1733,
        language: "Spanish",
        mapped: 120,
        summary: "",
      }),
      "d",
    );
    expect(rows.filter((r) => r.slug === "alcohol-use-disorder")).toEqual([]);
  });
});

describe("importMedlinePlus", () => {
  it("stores what it can and reports what it skipped", async () => {
    latest = { xml: pair(), date: "2026-12-08" };
    const result = await importMedlinePlus();
    expect(upserted).toHaveLength(1);
    expect(upserted[0]).toHaveLength(2);
    expect(result).toMatchObject({ source: "MedlinePlus", stored: 2 });
    expect(result.error).toContain("topic(s) skipped");
  });

  it("keeps the old copy, and says so, when nothing in the file is usable", async () => {
    latest = {
      xml: file(topic({ id: 1, language: "English" })),
      date: "2026-12-08",
    };
    const result = await importMedlinePlus();
    expect(upserted).toEqual([]);
    expect(result.stored).toBe(0);
    expect(result.error).toContain("No MedlinePlus topic could be used");
  });
});
