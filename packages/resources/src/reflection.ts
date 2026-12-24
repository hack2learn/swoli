/** Splits a long reflection after the last sentence end before `limit`; the rest goes behind "more". */
export function splitReflection(
  text: string,
  limit = 280,
): { preview: string; rest: string } {
  if (text.length <= limit) return { preview: text, rest: "" };
  let cut = text.lastIndexOf(". ", limit);
  if (cut <= 0) cut = text.lastIndexOf(" ", limit);
  if (cut <= 0) return { preview: text, rest: "" };
  return {
    preview: text.slice(0, cut + 1).trimEnd(),
    rest: text.slice(cut + 1).trim(),
  };
}
