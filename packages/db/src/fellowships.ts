import { ADDICTIONS } from "./addictions.ts";

export interface Fellowship {
  slug: string;
  name: string;
  /** Addiction topics the fellowship covers. Programs for any addiction list them all. */
  addictions: readonly string[];
  /** Who the meetings are for: people in recovery themselves, or their friends and family. */
  audience: "recovery" | "family";
  /** The fellowship's code at Reachout, if its meetings are read from there. */
  reachout?: string;
}

const ALL = ADDICTIONS.map((a) => a.slug);
const DRUGS = ["narcotics", "cannabis"];

// The migration function seeds the `fellowships` table from this list.
export const FELLOWSHIPS: readonly Fellowship[] = [
  // Read directly from their own servers (BMLT)
  {
    slug: "na",
    name: "Narcotics Anonymous",
    addictions: DRUGS,
    audience: "recovery",
  },

  // Alcohol
  {
    slug: "aa",
    name: "Alcoholics Anonymous",
    addictions: ["alcohol"],
    audience: "recovery",
    reachout: "AA",
  },
  {
    slug: "al-anon",
    name: "Al-Anon",
    addictions: ["alcohol"],
    audience: "family",
    reachout: "AL-ANON",
  },

  // Drugs
  {
    slug: "ca",
    name: "Cocaine Anonymous",
    addictions: ["narcotics"],
    audience: "recovery",
    reachout: "CA",
  },
  {
    slug: "cma",
    name: "Crystal Meth Anonymous",
    addictions: ["narcotics"],
    audience: "recovery",
    reachout: "CMA",
  },
  {
    slug: "ha",
    name: "Heroin Anonymous",
    addictions: ["narcotics"],
    audience: "recovery",
    reachout: "HA",
  },
  {
    slug: "pa",
    name: "Pills Anonymous",
    addictions: ["narcotics"],
    audience: "recovery",
    reachout: "PA",
  },
  {
    slug: "ma",
    name: "Marijuana Anonymous",
    addictions: ["cannabis"],
    audience: "recovery",
    reachout: "MA",
  },
  {
    slug: "nar-anon",
    name: "Nar-Anon",
    addictions: DRUGS,
    audience: "family",
    reachout: "NAR-ANON",
  },

  // Gambling
  {
    slug: "ga",
    name: "Gamblers Anonymous",
    addictions: ["gambling"],
    audience: "recovery",
    reachout: "GA",
  },
  {
    slug: "gam-anon",
    name: "Gam-Anon",
    addictions: ["gambling"],
    audience: "family",
    reachout: "GAM-ANON",
  },

  // Food
  {
    slug: "oa",
    name: "Overeaters Anonymous",
    addictions: ["food"],
    audience: "recovery",
    reachout: "OA",
  },
  {
    slug: "fa",
    name: "Food Addicts in Recovery Anonymous",
    addictions: ["food"],
    audience: "recovery",
    reachout: "FA",
  },

  // Sex and love
  {
    slug: "slaa",
    name: "Sex and Love Addicts Anonymous",
    addictions: ["sex-and-love"],
    audience: "recovery",
    reachout: "SLAA",
  },
  {
    slug: "saa",
    name: "Sex Addicts Anonymous",
    addictions: ["sex-and-love"],
    audience: "recovery",
    reachout: "SAA",
  },
  {
    slug: "sa",
    name: "Sexaholics Anonymous",
    addictions: ["sex-and-love"],
    audience: "recovery",
    reachout: "SA",
  },

  // Codependency
  {
    slug: "coda",
    name: "Co-Dependents Anonymous",
    addictions: ["codependency"],
    audience: "recovery",
    reachout: "CODA",
  },
  {
    slug: "aca",
    name: "Adult Children of Alcoholics & Dysfunctional Families",
    addictions: ["codependency"],
    audience: "recovery",
    reachout: "ACA",
  },

  // Programs for any addiction
  {
    slug: "smart",
    name: "SMART Recovery",
    addictions: ALL,
    audience: "recovery",
    reachout: "SMART",
  },
  {
    slug: "rd",
    name: "Recovery Dharma",
    addictions: ALL,
    audience: "recovery",
    reachout: "RD",
  },
  {
    slug: "refuge",
    name: "Refuge Recovery",
    addictions: ALL,
    audience: "recovery",
    reachout: "REFUGE",
  },
  {
    slug: "lifering",
    name: "LifeRing Secular Recovery",
    addictions: ["alcohol", ...DRUGS],
    audience: "recovery",
    reachout: "LIFERING",
  },
  {
    slug: "wfs",
    name: "Women for Sobriety",
    addictions: ["alcohol", ...DRUGS],
    audience: "recovery",
    reachout: "WFS",
  },
];

export type FellowshipSlug = string;
export type Audience = Fellowship["audience"];

/** Reachout codes of every fellowship read from Reachout. */
export const REACHOUT_CODES: string[] = FELLOWSHIPS.flatMap((f) =>
  f.reachout ? [f.reachout] : [],
);
