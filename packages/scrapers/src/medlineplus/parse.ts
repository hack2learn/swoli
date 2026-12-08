export interface ParsedTopic {
  id: number;
  language: string;
  title: string;
  url: string;
  alsoCalled: string[];
  /** The summary as HTML, not yet cleaned. */
  summaryHtml: string;
  /** The id of the same topic in the other language. */
  mappedId: number | null;
}

const XML_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
};

/** Decodes the five XML entities and numeric ones. MedlinePlus keeps its HTML escaped inside the XML. */
export function decodeXml(text: string): string {
  return text.replace(
    /&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi,
    (whole, code: string) => {
      if (code[0] === "#") {
        const n =
          code[1]?.toLowerCase() === "x"
            ? parseInt(code.slice(2), 16)
            : parseInt(code.slice(1), 10);
        return Number.isFinite(n) && n > 0 && n < 0x110000
          ? String.fromCodePoint(n)
          : whole;
      }
      return XML_ENTITIES[code.toLowerCase()] ?? whole;
    },
  );
}

function attributes(tag: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of tag.matchAll(/([A-Za-z][\w-]*)="([^"]*)"/g))
    out[m[1]!] = decodeXml(m[2]!);
  return out;
}

/** Where each topic starts in the file, by its MedlinePlus id. The file is large, so it is read once. */
export function indexTopics(xml: string): Map<number, number> {
  const index = new Map<number, number>();
  for (const m of xml.matchAll(/<health-topic\b[^>]*>/g)) {
    const id = Number(attributes(m[0])["id"]);
    if (Number.isInteger(id)) index.set(id, m.index!);
  }
  return index;
}

export function readTopic(
  xml: string,
  index: Map<number, number>,
  id: number,
): ParsedTopic | null {
  const start = index.get(id);
  if (start === undefined) return null;
  const end = xml.indexOf("</health-topic>", start);
  if (end === -1) return null;

  const block = xml.slice(start, end);
  const open = /^<health-topic\b[^>]*>/.exec(block)?.[0] ?? "";
  const attrs = attributes(open);
  const mapped = /<language-mapped-topic\b[^>]*>/.exec(block)?.[0];
  const mappedId = mapped ? Number(attributes(mapped)["id"]) : NaN;

  return {
    id,
    language: attrs["language"] ?? "",
    title: attrs["title"] ?? "",
    url: attrs["url"] ?? "",
    alsoCalled: [...block.matchAll(/<also-called>([\s\S]*?)<\/also-called>/g)]
      .map((m) => decodeXml(m[1]!).trim())
      .filter(Boolean),
    summaryHtml: decodeXml(
      /<full-summary>([\s\S]*?)<\/full-summary>/.exec(block)?.[1] ?? "",
    ),
    mappedId: Number.isInteger(mappedId) ? mappedId : null,
  };
}
