// Fellowships whose meetings we list, and the addiction topics each one covers.
// The migration function seeds the `fellowships` table from this list.
export const FELLOWSHIPS = [
  {
    slug: "na",
    name: "Narcotics Anonymous",
    addictions: ["narcotics", "cannabis"],
  },
] as const;

export type FellowshipSlug = (typeof FELLOWSHIPS)[number]["slug"];
