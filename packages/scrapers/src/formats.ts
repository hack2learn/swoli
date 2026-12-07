import type { MeetingFormat } from "@swoli/db";
import { languagesFromName } from "./languages.ts";

/** One entry from a BMLT server's list of meeting types (GetFormats). */
export interface BmltFormat {
  id: string;
  key_string?: string;
  /** The standard code shared by all BMLT servers, whatever the local letters or language. */
  world_id?: string;
  name_string?: string;
  lang?: string;
}

// Standard (NAWS) type codes. Local codes are not used because the same letter means different things on
// different servers ("D" is Discussion on one and Speaker/Discussion on another).
const WORLD_ID_TAGS: Record<string, MeetingFormat[]> = {
  OPEN: ["open"],
  CLOSED: ["closed"],
  W: ["women"],
  M: ["men"],
  GL: ["lgbtq"],
  Y: ["young_people"],
  BEG: ["beginners"],
  CW: ["children_welcome"],
  SPK: ["speaker"],
  "S-D": ["speaker", "discussion"],
  DISC: ["discussion"],
  STEP: ["step_study"],
  TOP: ["topic"],
  // Meetings that study a book or pamphlet.
  LIT: ["literature"],
  BT: ["literature"],
  JFT: ["literature"],
  SPAD: ["literature"],
  IW: ["literature"],
  IP: ["literature"],
  GP: ["literature"],
  LC: ["literature"],
  SWG: ["literature"],
  TRAD: ["traditions"],
  MED: ["meditation"],
  CAN: ["candlelight"],
  WCHR: ["wheelchair"],
  NS: ["non_smoking"],
};

/** Meetings marked "temporarily closed" are not running, so they are not listed. */
const TEMPORARILY_CLOSED = "TC";

export interface FormatIndex {
  /** Shared type id to standard code. */
  byId: Map<string, string>;
  /** Local letters to standard code, for listings that do not carry type ids. */
  byKey: Map<string, string>;
  /** Language types: shared type id (or local letters) to the languages the type names. */
  languageById: Map<string, string[]>;
  languageByKey: Map<string, string[]>;
}

export function buildFormatIndex(formats: BmltFormat[]): FormatIndex {
  const byId = new Map<string, string>();
  const byKey = new Map<string, string>();
  const languageById = new Map<string, string[]>();
  const languageByKey = new Map<string, string[]>();
  for (const f of formats) {
    const world = f.world_id?.trim();
    if (!world) continue;
    byId.set(String(f.id), world);
    if (f.key_string) byKey.set(f.key_string.trim().toLowerCase(), world);
    if (world === "LANG") {
      const languages = languagesFromName(f.name_string);
      if (languages.length) {
        languageById.set(String(f.id), languages);
        if (f.key_string)
          languageByKey.set(f.key_string.trim().toLowerCase(), languages);
      }
    }
  }
  return { byId, byKey, languageById, languageByKey };
}

/** The standard codes of a listing, from its type ids or, if it has none, its local letters. */
export function worldIdsOf(
  raw: { format_shared_id_list?: string; formats?: string },
  index: FormatIndex,
): string[] {
  const ids = (raw.format_shared_id_list ?? "")
    .split(",")
    .map((i) => i.trim())
    .filter(Boolean);
  const keys = (raw.formats ?? "")
    .split(",")
    .map((k) => k.replace("♿", "").trim().toLowerCase())
    .filter(Boolean);

  const found = ids.length
    ? ids.map((i) => index.byId.get(i))
    : keys.map((k) => index.byKey.get(k));
  return [...new Set(found.filter((w): w is string => Boolean(w)))];
}

export function isTemporarilyClosed(worldIds: string[]): boolean {
  return worldIds.includes(TEMPORARILY_CLOSED);
}

export function tagsOf(worldIds: string[]): MeetingFormat[] {
  return [...new Set(worldIds.flatMap((w) => WORLD_ID_TAGS[w] ?? []))];
}

/** The languages named by a listing's language types (empty if it has none). */
export function languageTypesOf(
  raw: { format_shared_id_list?: string; formats?: string },
  index: FormatIndex,
): string[] {
  const ids = (raw.format_shared_id_list ?? "")
    .split(",")
    .map((i) => i.trim())
    .filter(Boolean);
  const keys = (raw.formats ?? "")
    .split(",")
    .map((k) => k.replace("♿", "").trim().toLowerCase())
    .filter(Boolean);
  const found = ids.length
    ? ids.map((i) => index.languageById.get(i))
    : keys.map((k) => index.languageByKey.get(k));
  return [...new Set(found.flatMap((l) => l ?? []))];
}

export function emptyFormatIndex(): FormatIndex {
  return {
    byId: new Map(),
    byKey: new Map(),
    languageById: new Map(),
    languageByKey: new Map(),
  };
}
