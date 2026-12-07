// Fellowships whose meetings we list, and the addiction topics each one covers.
// `audience` says who the meetings are for: people in recovery themselves, or their friends and family.
// The migration function seeds the `fellowships` table from this list.
export const FELLOWSHIPS = [
  {
    slug: "na",
    name: "Narcotics Anonymous",
    addictions: ["narcotics", "cannabis"],
    audience: "recovery",
  },
  {
    slug: "al-anon",
    name: "Al-Anon",
    addictions: ["alcohol"],
    audience: "family",
  },
  {
    slug: "nar-anon",
    name: "Nar-Anon",
    addictions: ["narcotics", "cannabis"],
    audience: "family",
  },
  {
    slug: "gam-anon",
    name: "Gam-Anon",
    addictions: ["gambling"],
    audience: "family",
  },
] as const;

export type FellowshipSlug = (typeof FELLOWSHIPS)[number]["slug"];
export type Audience = (typeof FELLOWSHIPS)[number]["audience"];
