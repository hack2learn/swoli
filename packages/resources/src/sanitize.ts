/**
 * Cleans HTML from outside before it is stored or shown. Only a few plain tags survive (paragraphs,
 * headings, lists, bold, italic, links), and a link survives only if it points to an https address. Scripts,
 * styles, comments, event handlers, inline styles, images, forms and every other tag or attribute are removed,
 * and tags are closed so one bad fragment cannot break the page around it.
 */

const KEEP = new Set([
  "p",
  "h2",
  "h3",
  "ul",
  "ol",
  "li",
  "strong",
  "em",
  "br",
  "a",
]);
const VOID = new Set(["br"]);

/** Tags renamed on the way through. MedlinePlus starts at h3; our page title is the h1, so its sections are h2. */
const RENAME: Record<string, string> = {
  h2: "h2",
  h3: "h2",
  h4: "h3",
  b: "strong",
  i: "em",
};

const HTTPS_URL = /^https:\/\/[^\s"'<>`\\]+$/i;

function escapeStray(text: string): string {
  return text.replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function hrefOf(attributes: string): string | null {
  const match = /\bhref\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(attributes);
  const raw = (match?.[1] ?? match?.[2] ?? "").trim();
  // Browsers ignore tabs, newlines and control characters inside a scheme, so "java\tscript:" must not slip by.
  // eslint-disable-next-line no-control-regex
  const compact = raw.replace(/[\u0000-\u001f\u007f]/g, "");
  return HTTPS_URL.test(compact) ? compact : null;
}

export function sanitizeHtml(input: string): string {
  const html = input
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(
      /<(script|style|iframe|object|embed|noscript|template)\b[\s\S]*?<\/\1\s*>/gi,
      "",
    )
    // An opening tag with no end, for example "<script src=x", would otherwise leak its text.
    .replace(
      /<(script|style|iframe|object|embed|noscript|template)\b[^>]*$/gi,
      "",
    );

  const out: string[] = [];
  const open: string[] = [];
  const tag = /<(\/?)([a-zA-Z][a-zA-Z0-9]*)\b([^>]*)>/g;
  let last = 0;

  for (let m = tag.exec(html); m; m = tag.exec(html)) {
    out.push(escapeStray(html.slice(last, m.index)));
    last = m.index + m[0].length;

    const closing = m[1] === "/";
    const original = m[2]!.toLowerCase();
    const name = RENAME[original] ?? original;
    if (!KEEP.has(name)) continue;

    if (closing) {
      const at = open.lastIndexOf(name);
      if (at === -1) continue;
      while (open.length > at) out.push(`</${open.pop()}>`);
      continue;
    }

    if (name === "a") {
      const href = hrefOf(m[3] ?? "");
      if (!href) continue; // keep the text, drop the link
      out.push(`<a href="${href}" rel="noopener noreferrer">`);
      open.push("a");
      continue;
    }

    if (VOID.has(name)) {
      out.push(`<${name}>`);
      continue;
    }
    out.push(`<${name}>`);
    open.push(name);
  }

  out.push(escapeStray(html.slice(last)));
  while (open.length) out.push(`</${open.pop()}>`);
  return out.join("").replace(/\s+/g, " ").replace(/> </g, "><").trim();
}

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  rsquo: "\u2019",
  lsquo: "\u2018",
  rdquo: "\u201d",
  ldquo: "\u201c",
  ndash: "\u2013",
  mdash: "\u2014",
  hellip: "\u2026",
};

/** Plain text from HTML (tags removed, entities decoded), for short previews. */
export function htmlToText(html: string): string {
  return html
    .replace(/<\/(p|li|h2|h3)>/gi, " ")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]*>/g, "")
    .replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (whole, code: string) => {
      if (code[0] === "#") {
        const n =
          code[1]?.toLowerCase() === "x"
            ? parseInt(code.slice(2), 16)
            : parseInt(code.slice(1), 10);
        return Number.isFinite(n) && n > 0 && n < 0x110000
          ? String.fromCodePoint(n)
          : whole;
      }
      return ENTITIES[code.toLowerCase()] ?? whole;
    })
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * The start of the first real paragraph, cut at a word, for topic cards. A paragraph that only introduces a
 * list (it ends with a colon) or is a few words long is skipped, because on its own it says nothing.
 */
export function firstParagraphPreview(html: string, max = 190): string {
  const paragraphs = [...html.matchAll(/<p>([\s\S]*?)<\/p>/gi)].map((m) =>
    htmlToText(m[1]!),
  );
  const text =
    paragraphs.find((p) => p.length >= 60 && !/[:：]\s*$/.test(p)) ??
    paragraphs.find((p) => p.length > 0) ??
    htmlToText(html);
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), 40))}\u2026`;
}
