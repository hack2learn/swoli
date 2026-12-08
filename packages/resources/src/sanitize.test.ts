import { ADDICTIONS } from "@swoli/db";
import { describe, expect, it } from "vitest";
import {
  HEALTH_TOPICS,
  findHealthTopic,
  firstParagraphPreview,
  healthTopicsFor,
  htmlToText,
  sanitizeHtml,
} from "./index.ts";

describe("sanitizeHtml", () => {
  it("keeps plain structure", () => {
    const html =
      "<h3>What is it?</h3><p>Some <strong>bold</strong> and <em>italic</em> text.</p><ul><li>One</li><li>Two</li></ul>";
    expect(sanitizeHtml(html)).toBe(
      "<h2>What is it?</h2><p>Some <strong>bold</strong> and <em>italic</em> text.</p><ul><li>One</li><li>Two</li></ul>",
    );
  });

  it("moves headings down one level, so the page title stays the only h1", () => {
    expect(sanitizeHtml("<h3>A</h3><h4>B</h4>")).toBe("<h2>A</h2><h3>B</h3>");
  });

  it("removes scripts and styles together with what is inside them", () => {
    expect(
      sanitizeHtml("<p>Hi</p><script>alert(1)</script><style>p{x:y}</style>"),
    ).toBe("<p>Hi</p>");
    expect(sanitizeHtml("<p>Hi</p><SCRIPT>steal()</SCRIPT >")).toBe(
      "<p>Hi</p>",
    );
    expect(sanitizeHtml("<p>Hi</p><script src=x")).toBe("<p>Hi</p>");
  });

  it("removes event handlers, inline styles and every other attribute", () => {
    expect(
      sanitizeHtml(
        '<p onclick="x()" style="color:red" class="a" id="b">Hi</p>',
      ),
    ).toBe("<p>Hi</p>");
    expect(
      sanitizeHtml(
        '<a href="https://medlineplus.gov/x.html" onclick="x()" target="_blank">Go</a>',
      ),
    ).toBe(
      '<a href="https://medlineplus.gov/x.html" rel="noopener noreferrer">Go</a>',
    );
  });

  it("keeps only https links, and keeps the text of any other", () => {
    expect(sanitizeHtml('<a href="javascript:alert(1)">Bad</a>')).toBe("Bad");
    expect(sanitizeHtml('<a href="JaVaScRiPt:alert(1)">Bad</a>')).toBe("Bad");
    expect(sanitizeHtml('<a href="java\tscript:alert(1)">Bad</a>')).toBe("Bad");
    expect(sanitizeHtml('<a href="data:text/html;base64,AAAA">Bad</a>')).toBe(
      "Bad",
    );
    expect(sanitizeHtml('<a href="http://example.org">Plain http</a>')).toBe(
      "Plain http",
    );
    expect(sanitizeHtml('<a href="/relative">Relative</a>')).toBe("Relative");
    expect(sanitizeHtml("<a>No link</a>")).toBe("No link");
  });

  it("drops images, forms, frames and other tags but keeps their text", () => {
    expect(sanitizeHtml('<p>A<img src="x" onerror="y()">B</p>')).toBe(
      "<p>AB</p>",
    );
    expect(sanitizeHtml("<form><input name=a>Text</form>")).toBe("Text");
    expect(
      sanitizeHtml('<iframe src="https://x.test">in</iframe><p>ok</p>'),
    ).toBe("<p>ok</p>");
    expect(sanitizeHtml("<table><tr><td>Cell</td></tr></table>")).toBe("Cell");
  });

  it("removes comments", () => {
    expect(sanitizeHtml("<p>A</p><!-- <script>x</script> --><p>B</p>")).toBe(
      "<p>A</p><p>B</p>",
    );
  });

  it("closes what was left open and ignores stray closing tags", () => {
    expect(sanitizeHtml("<p>One <strong>two")).toBe(
      "<p>One <strong>two</strong></p>",
    );
    expect(sanitizeHtml("</p></strong><p>Hi</p>")).toBe("<p>Hi</p>");
    expect(sanitizeHtml("<ul><li>One<li>Two</ul>")).toBe(
      "<ul><li>One<li>Two</li></li></ul>",
    );
  });

  it("escapes a stray angle bracket in text", () => {
    expect(sanitizeHtml("<p>1 < 2</p>")).toBe("<p>1 &lt; 2</p>");
  });

  it("is safe to run twice", () => {
    const once = sanitizeHtml(
      '<h3>A</h3><p>B <a href="https://x.test/y?a=1&amp;b=2">C</a></p>',
    );
    expect(sanitizeHtml(once)).toBe(once);
  });

  it("keeps the entities MedlinePlus uses", () => {
    expect(sanitizeHtml("<p>Tom &amp; Jerry&nbsp;&rsquo;s</p>")).toBe(
      "<p>Tom &amp; Jerry&nbsp;&rsquo;s</p>",
    );
  });
});

describe("previews", () => {
  it("turns HTML into plain text", () => {
    expect(
      htmlToText("<p>Tom &amp; Jerry&nbsp;<em>ran</em></p><p>Away&#33;</p>"),
    ).toBe("Tom & Jerry ran Away!");
  });

  it("cuts the first paragraph at a word", () => {
    const html = `<h2>Head</h2><p>${"word ".repeat(80)}</p><p>Second</p>`;
    const preview = firstParagraphPreview(html, 60);
    expect(preview.length).toBeLessThanOrEqual(62);
    expect(preview.endsWith("\u2026")).toBe(true);
    expect(preview).not.toContain("Second");
  });

  it("skips a lead-in to a list and a stub, and uses the first real paragraph", () => {
    const html =
      "<h2>What is drug use?</h2><p>Drug use, or misuse, includes:</p><ul><li>A</li></ul><p>Short.</p>" +
      "<p>Young people may try drugs because of curiosity, peer pressure or stress at home or school.</p>";
    expect(firstParagraphPreview(html)).toBe(
      "Young people may try drugs because of curiosity, peer pressure or stress at home or school.",
    );
  });

  it("falls back to the first paragraph when none is long enough", () => {
    expect(firstParagraphPreview("<p>Only this.</p>")).toBe("Only this.");
  });

  it("keeps a short paragraph whole", () => {
    expect(firstParagraphPreview("<p>Short one.</p>")).toBe("Short one.");
  });
});

describe("health topics list", () => {
  it("has unique slugs and ids", () => {
    const slugs = HEALTH_TOPICS.map((t) => t.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    const ids = HEALTH_TOPICS.flatMap((t) => [t.ids.en, t.ids.es]);
    expect(new Set(ids).size).toBe(ids.length);
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9-]+$/);
  });

  it("names site topics that exist", () => {
    const valid = ADDICTIONS.map((a) => a.slug as string);
    for (const t of HEALTH_TOPICS) {
      if (t.topics !== "all")
        for (const x of t.topics) expect(valid, t.slug).toContain(x);
    }
  });

  it("has something for the main addiction topics", () => {
    for (const slug of [
      "alcohol",
      "narcotics",
      "cannabis",
      "nicotine",
      "gambling",
      "food",
    ] as const) {
      expect(healthTopicsFor(slug).length, slug).toBeGreaterThan(0);
    }
  });

  it("keeps substance topics away from gambling and food", () => {
    const gambling = healthTopicsFor("gambling").map((t) => t.slug);
    expect(gambling).toContain("compulsive-gambling");
    expect(gambling).not.toContain("alcohol-use-disorder");
    expect(gambling).not.toContain("opioid-overdose");
    expect(gambling).toContain("stress");
  });

  it("shows every topic when none is chosen, and finds one by slug", () => {
    expect(healthTopicsFor(null)).toHaveLength(HEALTH_TOPICS.length);
    expect(findHealthTopic("heroin")?.ids.en).toBe(285);
    expect(findHealthTopic("nope")).toBeUndefined();
  });
});
