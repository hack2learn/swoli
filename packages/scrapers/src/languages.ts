/**
 * Language information from the sources, as lower-case ISO 639 codes.
 *
 * - Meeting Guide sources list language codes among a meeting's types (S = Spanish, ITA = Italian...).
 * - BMLT sources give a listing language plus, for some meetings, a language type whose name is written
 *   in the server's own language ("Español", "Englisch", "Venäjä").
 */

const MEETING_GUIDE_CODES: Record<string, string> = {
  AF: "af",
  AM: "am",
  AR: "ar",
  BG: "bg",
  DA: "da",
  DE: "de",
  EL: "el",
  EN: "en",
  FA: "fa",
  FI: "fi",
  FR: "fr",
  HE: "he",
  HI: "hi",
  HR: "hr",
  HU: "hu",
  IS: "is",
  ITA: "it",
  JA: "ja",
  KA: "ka",
  KOR: "ko",
  LT: "lt",
  ML: "ml",
  MT: "mt",
  NE: "ne",
  NL: "nl",
  NO: "no",
  POL: "pl",
  POR: "pt",
  PUN: "pa",
  RUS: "ru",
  S: "es",
  SK: "sk",
  SL: "sl",
  SV: "sv",
  TH: "th",
  TL: "tl",
  TUR: "tr",
  UK: "uk",
  ASL: "ase",
};

/** Language codes among a Meeting Guide meeting's types. */
export function languagesFromTypes(types: string[]): string[] {
  return [
    ...new Set(
      types
        .map((t) => MEETING_GUIDE_CODES[t.toUpperCase()])
        .filter((c): c is string => Boolean(c)),
    ),
  ];
}

// Words for languages, in the languages BMLT servers write their type names in.
const NAME_PATTERNS: [RegExp, string][] = [
  [/espa[nñ]ol|spanish|spanisch|espagnol|espanhol|spagnolo|\bsp(an)?\b/i, "es"],
  [/english|englisch|anglais|ingl[eé]s|inglese|engels|englanti|\beng\b/i, "en"],
  [/deutsch|german|allemand|alem[aã]o|tedesco|saksa/i, "de"],
  [/fran[cç]ais|french|franz[oö]sisch|franc[eê]s|francese|ranska/i, "fr"],
  [/italiano|italian|italienisch|italien|italiaans|italia/i, "it"],
  [/russisch|russian|venäjä|russe|russo|ruso|рус/i, "ru"],
  [/persian|farsi|persisch|persan|persa/i, "fa"],
  [/polnisch|polish|polonais|polaco|polski/i, "pl"],
  [/ukrainisch|ukrainian|ukrainien|ucraniano/i, "uk"],
  [/lithuanian|litauisch|lituanien|liettua/i, "lt"],
  [/finnish|finnisch|finnois|suomi/i, "fi"],
  [/swedish|schwedisch|su[eé]dois|ruotsi/i, "sv"],
  [/portugu[eê]s|portuguese|portugiesisch|portugais/i, "pt"],
  [/vietnamese|vietnam/i, "vi"],
  [/armenian|armenisch|arm[eé]nien/i, "hy"],
  [/american sign language|\basl\b/i, "ase"],
  [/inuktit|inuktik/i, "iu"],
  [/\binnu\b/i, "moe"],
];

/** The languages named by a BMLT language type ("Español/Spanish" gives es and en). Unknown names give none. */
export function languagesFromName(name: string | undefined): string[] {
  if (!name) return [];
  return [
    ...new Set(
      NAME_PATTERNS.filter(([pattern]) => pattern.test(name)).map(
        ([, code]) => code,
      ),
    ),
  ];
}

/** A BMLT listing language ("en", "pt-BR") as a plain two or three letter code. */
export function listingLanguage(value: string | undefined): string | null {
  const code = value?.trim().toLowerCase().split(/[-_]/)[0];
  return code && /^[a-z]{2,3}$/.test(code) ? code : null;
}
