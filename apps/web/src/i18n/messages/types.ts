import type { AddictionSlug } from "@swoli/db";

export interface SectionText {
  /** Card title on the home page. */
  card: string;
  /** Card description on the home page. */
  cardText: string;
  /** Page heading. */
  title: string;
  /** Page introduction. */
  summary: string;
}

export interface Messages {
  siteName: string;
  description: string;
  nav: {
    main: string;
    meetings: string;
    resources: string;
    activities: string;
    events: string;
    stories: string;
    about: string;
  };
  selectors: {
    addictionLabel: string;
    allTopics: string;
    languageLabel: string;
    apply: string;
  };
  addictions: Record<AddictionSlug, string>;
  home: {
    tagline: string;
    heroAlt: string;
    showingAll: { strong: string; rest: string };
    showingFor: { strong: (topic: string) => string; rest: string };
  };
  sections: {
    meetings: SectionText;
    resources: SectionText;
    activities: SectionText;
    events: SectionText;
    stories: SectionText;
  };
  comingSoon: {
    badge: string;
    willSee: (topic: string) => string;
    chooseTopic: string;
  };
  about: {
    title: string;
    heading: string;
    intro: string;
    privacyHeading: string;
    privacyItems: string[];
    outro: string;
  };
  notFound: {
    title: string;
    back: string;
  };
  footer: {
    text: string;
    aboutLink: string;
  };
}
