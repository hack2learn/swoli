import type { LocalizedText } from "./types.ts";

/** The text in a language, or English when it has not been translated yet. */
export function localized(text: LocalizedText, locale: string): string {
  return text[locale] ?? text.en;
}
