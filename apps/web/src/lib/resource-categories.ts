import { RESOURCES, type ResourceType } from "@swoli/resources";
import type { Messages } from "../i18n/messages/types.ts";

type LibraryKey = keyof Messages["library"];

export interface ResourceCategory {
  /** The address: /resources/<slug>. */
  slug: string;
  /** The kinds of entry that belong here. */
  types: ResourceType[];
  /** Keys of the title and the one-line description in the messages. */
  title: LibraryKey;
  text: LibraryKey;
}

/** The kinds of resource a visitor can choose between. Every kind of entry belongs to exactly one. */
export const RESOURCE_CATEGORIES: readonly ResourceCategory[] = [
  {
    slug: "helplines",
    types: ["helpline"],
    title: "sectionHelplines",
    text: "sectionHelplinesText",
  },
  {
    slug: "treatment",
    types: ["treatment"],
    title: "sectionTreatment",
    text: "sectionTreatmentText",
  },
  {
    slug: "support-groups",
    types: ["program"],
    title: "sectionProgram",
    text: "sectionProgramText",
  },
  {
    slug: "reading",
    types: ["literature", "daily"],
    title: "sectionLiterature",
    text: "sectionLiteratureText",
  },
  {
    slug: "daily",
    types: ["daily"],
    title: "sectionDaily",
    text: "sectionDailyText",
  },
  {
    slug: "tools",
    types: ["tool"],
    title: "sectionTool",
    text: "sectionToolText",
  },
  {
    slug: "podcasts",
    types: ["podcast"],
    title: "sectionPodcast",
    text: "sectionPodcastText",
  },
  {
    slug: "guides",
    types: ["guide"],
    title: "sectionGuide",
    text: "sectionGuideText",
  },
  {
    slug: "harm-reduction",
    types: ["harm-reduction"],
    title: "sectionHarm",
    text: "sectionHarmText",
  },
];

export function findCategory(
  slug: string | undefined,
): ResourceCategory | undefined {
  return RESOURCE_CATEGORIES.find((c) => c.slug === slug);
}

/** True when some entry of these kinds is scoped to countries, not worldwide. */
export function hasCountryScopedContent(types: ResourceType[]): boolean {
  return RESOURCES.some(
    (r) => types.includes(r.type) && !r.countries.includes("*"),
  );
}
