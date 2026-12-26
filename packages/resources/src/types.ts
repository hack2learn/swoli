import type { AddictionSlug } from "@swoli/db";

/**
 * Text in more than one language. English is required; a language that is missing falls back to English, so
 * a new language can be added one entry at a time. (A test requires every language the site offers.)
 */
export type LocalizedText = { en: string } & Record<string, string>;

export type ResourceType =
  | "helpline" // a phone, text or chat line
  | "treatment" // a place or finder for professional treatment
  | "program" // a mutual-support fellowship or online programme
  | "literature" // books and pamphlets
  | "daily" // a daily reading
  | "tool" // an app, quiz or worksheet
  | "podcast" // an audio show about addiction and recovery
  | "guide" // information and guides
  | "harm-reduction"; // overdose and safer-use information

/** Who runs it. Shown on every card, so people can tell fellowship material from the rest. */
export type Origin =
  "fellowship" | "government" | "nonprofit" | "university" | "independent";

export type Access = "free" | "paid" | "audio" | "sign" | "app";

export interface Contact {
  kind: "call" | "text" | "chat";
  /** What is shown, for example "988" or "Text SHOUT to 85258". */
  label: LocalizedText;
  /** A tel:, sms: or https: link. */
  href: string;
}

export interface Resource {
  /** Stable, lower-case, unique. */
  id: string;
  type: ResourceType;
  /** The name in its own language, for example "Línea de la Vida". */
  name: string;
  organization: string;
  origin: Origin;
  /** The official page. We link to it; we never copy its text. */
  url: string;
  summary: LocalizedText;
  /** Cost, hours, limits or anything else worth knowing before using it. */
  note?: LocalizedText;
  /** ISO 3166 country codes where it applies, or "*" for everywhere. */
  countries: string[];
  /** Languages it is available in (ISO 639-1). */
  languages: string[];
  /** Addiction topics, or "all". */
  topics: AddictionSlug[] | "all";
  audience: "recovery" | "family" | "both";
  access: Access[];
  contacts?: Contact[];
  /** A line for people in emotional crisis (as opposed to an addiction service). */
  crisis?: boolean;
  /** Sorts within a section; lower comes first. */
  order?: number;
  /** The day this entry was last checked against its official source (YYYY-MM-DD). */
  verified: string;
}

export interface EmergencyNumber {
  /** ISO 3166 country code. */
  country: string;
  numbers: { tel: string; display: string; label: LocalizedText }[];
}
