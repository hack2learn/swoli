import type { AddictionSlug } from "@swoli/db";
import type { Locale } from "./locales.ts";
import { en } from "./messages/en.ts";
import { es } from "./messages/es.ts";
import type { Messages } from "./messages/types.ts";

const CATALOGS: Record<Locale, Messages> = { en, es };

export function getMessages(locale: Locale): Messages {
  return CATALOGS[locale];
}

/** Translated name of an addiction topic; falls back to the name stored in the database. */
export function addictionName(
  messages: Messages,
  slug: string,
  fallback: string,
): string {
  return messages.addictions[slug as AddictionSlug] ?? fallback;
}

export * from "./locales.ts";
export type { Messages } from "./messages/types.ts";
