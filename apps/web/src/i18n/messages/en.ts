import type { Messages } from "./types.ts";

export const en: Messages = {
  siteName: "Sober Way of Life",
  description:
    "Meetings, resources and community for a sober way of life, anywhere in the world.",
  nav: {
    main: "Main",
    meetings: "Meetings",
    resources: "Resources",
    activities: "Activities",
    events: "Events",
    stories: "Stories",
    about: "About",
  },
  selectors: {
    addictionLabel: "Topic",
    allTopics: "All topics",
    languageLabel: "Language",
    apply: "Apply",
  },
  addictions: {
    alcohol: "Alcohol",
    narcotics: "Drugs & narcotics",
    cannabis: "Cannabis",
    gambling: "Gambling",
    nicotine: "Nicotine & tobacco",
    food: "Food & eating",
    "sex-and-love": "Sex & love",
    codependency: "Codependency",
    "internet-gaming": "Internet & gaming",
  },
  home: {
    tagline:
      "Meetings, resources and community for a sober way of life, wherever you are.",
    heroAlt: "Sunrise over green hills with a path winding toward the light",
    showingAll: {
      strong: "Showing all topics.",
      rest: "Choose one in the menu at the top to see content for your situation. Your choice stays in your browser.",
    },
    showingFor: {
      strong: (topic) => `Showing content for ${topic}.`,
      rest: "Change it any time with the menu at the top.",
    },
  },
  sections: {
    meetings: {
      card: "Find a meeting",
      cardText: "In-person and online meetings, anywhere in the world.",
      title: "Meeting finder",
      summary:
        "Find in-person and online meetings anywhere in the world, with filters for day, time and topic.",
    },
    resources: {
      card: "Resources",
      cardText: "Trusted articles, tools and helplines.",
      title: "Resources",
      summary:
        "Trusted articles, tools and helplines, kept up to date automatically.",
    },
    activities: {
      card: "Sober activities",
      cardText: "Things to do that do not revolve around drinking or using.",
      title: "Sober activities",
      summary:
        "Activities shared by the community, from hikes to board game nights.",
    },
    events: {
      card: "Events",
      cardText: "Gatherings, workshops and celebrations near you or online.",
      title: "Events",
      summary: "Gatherings and workshops added by the community.",
    },
    stories: {
      card: "Stories",
      cardText: "Real experiences from people on the same road.",
      title: "Stories",
      summary:
        "Experiences shared by people in recovery, anonymously if they prefer.",
    },
  },
  comingSoon: {
    badge: "Coming soon",
    willSee: (topic) => `You will see ${topic} content here.`,
    chooseTopic: "Choose a topic above to focus this page.",
  },
  about: {
    title: "About",
    heading: "About Sober Way of Life",
    intro:
      "Sober Way of Life is a free, global place to find meetings, resources and community for people building a sober life, and for the people who support them.",
    privacyHeading: "Privacy principles",
    privacyItems: [
      "No advertising and no third-party trackers or analytics.",
      "The topic you choose (for example alcohol or gambling) is stored only in a cookie in your browser. It is not logged and not shared.",
      "Browsing is open to everyone without an account.",
      "Accounts, when they arrive, will need only a username. No real name and no email address will be required.",
    ],
    outro: "This site is a work in progress. More is on the way.",
  },
  notFound: {
    title: "Page not found",
    back: "Back to the home page",
  },
  footer: {
    text: "No trackers, no ads. Your topic and language choices are stored only in cookies in your browser.",
    aboutLink: "About & privacy",
  },
};
