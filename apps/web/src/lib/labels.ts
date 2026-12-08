import type { MeetingFormat } from "@swoli/db";

/** Labels people look for first. They are shown as highlighted chips, not among the plain tags. */
const VALUE_LABELS: MeetingFormat[] = [
  "secular",
  "secular_friendly",
  "lgbtq",
  "lgbtq_friendly",
  "lgbtq_likely",
  "children_welcome",
];

/**
 * The highlighted labels for a meeting. A stronger label replaces the weaker ones it implies:
 * "Secular" instead of also "Secular-friendly", "LGBTQIA+" instead of also "LGBTQIA+ friendly".
 */
export function valueLabels(formats: readonly string[]): MeetingFormat[] {
  const has = (f: string) => formats.includes(f);
  const out: MeetingFormat[] = [];

  if (has("secular")) out.push("secular");
  else if (has("secular_friendly")) out.push("secular_friendly");

  if (has("lgbtq")) out.push("lgbtq");
  else if (has("lgbtq_friendly")) out.push("lgbtq_friendly");
  else if (has("lgbtq_likely")) out.push("lgbtq_likely");

  if (has("children_welcome")) out.push("children_welcome");
  return out;
}

/** The plain tags: everything that is not one of the highlighted labels. */
export function plainTags(formats: readonly string[]): string[] {
  return formats.filter((f) => !(VALUE_LABELS as string[]).includes(f));
}
