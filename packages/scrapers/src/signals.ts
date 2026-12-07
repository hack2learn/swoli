import type { MeetingFormat } from "@swoli/db";

/**
 * Labels that listings rarely carry as a type but often show in their name or notes.
 *
 * There are two levels, so people can tell how sure we are:
 *  - stated: the listing says so ("LGBTQ+ friendly", "secular", or a type code from the source);
 *  - likely: the name or notes only suggest it ("Rainbow Group", "agnostics welcome").
 * Nothing here looks at addresses, so a street called "Gay Street" cannot trigger anything.
 */

// A word about the LGBTQ+ community, as a whole word so "transportation" or "pregnant" do not match.
const LGBTQ_WORD = String.raw`(?:lgbt\w*|glbt\w*|queer|gay|lesbian|bisexual|trans(?:gender|sexual)?|non-?binary|genderqueer|two[- ]spirit|rainbow)`;
const WELCOMING = String.raw`(?:friendly|welcom\w*|affirming|inclusive|safe|allies|ally)`;

const LGBTQ_STATED = [
  // "LGBTQ+ friendly", "queer-welcoming", "trans inclusive"
  new RegExp(String.raw`\b${LGBTQ_WORD}\W{0,3}${WELCOMING}`, "i"),
  // "welcoming to LGBTQ", "all are welcome, including LGBTQ"
  new RegExp(String.raw`\b${WELCOMING}\b.{0,25}\b${LGBTQ_WORD}\b`, "i"),
  /\ball (?:genders|identities|orientations) (?:are )?welcome/i,
];

// (?!-\w) so the start of a longer hyphenated word ("trans-pacific") does not count.
const LGBTQ_LIKELY = new RegExp(String.raw`\b${LGBTQ_WORD}\b(?!-\w)`, "i");

// Wording that makes it clear nobody has to believe in anything.
const SECULAR_STATED = /\bsecular\b/i;
const SECULAR_LIKELY =
  /\b(?:agnostic\w*|atheis\w*|freethink\w*|non-?theis\w*|non-?religious|humanist\w*)\b|\bany faith or none\b|\bno prayers?\b|\b(?:do not|don'?t|doesn'?t|does not) pray\b|\bwithout prayer\b|\bno (?:higher power|god)\b/i;

/** Adds the labels that follow from a listing's name and notes, and from labels it already has. */
export function deriveSignals(
  name: string,
  notes: string | null,
  formats: readonly MeetingFormat[],
  /** Reachout's estimate of how secular-friendly a meeting is: 5 listed as secular, 3-4 friendly signs. */
  secularScore?: number | null,
): MeetingFormat[] {
  const out = new Set<MeetingFormat>(formats);
  const text = `${name}\n${notes ?? ""}`;

  // Secular
  if (secularScore === 5 || SECULAR_STATED.test(text)) out.add("secular");
  if (secularScore != null && secularScore >= 3) out.add("secular_friendly");
  if (SECULAR_LIKELY.test(text)) out.add("secular_friendly");
  if (out.has("secular")) out.add("secular_friendly");

  // LGBTQ+. A meeting for the community is friendly to it by definition.
  if (out.has("lgbtq") || LGBTQ_STATED.some((r) => r.test(text)))
    out.add("lgbtq_friendly");
  if (!out.has("lgbtq_friendly") && LGBTQ_LIKELY.test(text))
    out.add("lgbtq_likely");

  return [...out];
}
