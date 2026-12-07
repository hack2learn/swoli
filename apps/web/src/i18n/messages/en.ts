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
  finder: {
    placeLabel: "City or address",
    placePlaceholder: "Berlin, 10001, Mexico City…",
    search: "Search",
    useLocation: "Use my location",
    locating: "Finding your location…",
    locationFailed:
      "We couldn't get your location. Type a city or address instead.",
    distanceLabel: "Within",
    daysLabel: "Days",
    timeLabel: "Time of day",
    anyTime: "Any time",
    morning: "Morning",
    afternoon: "Afternoon",
    evening: "Evening",
    overnight: "Overnight",
    venueLabel: "Where",
    venueAny: "In person and online",
    venueInPerson: "In person",
    venueOnline: "Online",
    venueHybrid: "Hybrid",
    formatsLabel: "Meeting type",
    formats: {
      open: "Open",
      closed: "Closed",
      women: "Women",
      men: "Men",
      lgbtq: "LGBTQIA+",
      young_people: "Young people",
      beginners: "Beginners",
      children_welcome: "Children welcome",
      speaker: "Speaker",
      discussion: "Discussion",
      step_study: "Step study",
      topic: "Topic",
      literature: "Literature study",
      traditions: "Traditions",
      meditation: "Meditation",
      candlelight: "Candlelight",
      wheelchair: "Wheelchair accessible",
      non_smoking: "No smoking",
    },
    formatHints: {
      open: "Open (friends and family welcome)",
      closed: "Closed (for people in recovery)",
    },
    groupWho: "Who it's for",
    groupFormat: "Meeting format",
    groupAccess: "Access",
    filters: "Filters",
    forLabel: "I'm looking for",
    forRecovery: "Meetings for people in recovery",
    forFamily: "Meetings for friends and family",
    audienceFamily: "Friends & family",
    allAddictions: "All addictions",
    showDetails: "Details and how to join",
    howToJoin: "How to join",
    howToJoinOnline:
      "Select Join online. If it asks for a meeting ID or passcode, you'll find it in the notes below.",
    howToJoinInPerson:
      "Just go to the address below. You don't need to sign up or tell anyone you're coming.",
    howToJoinFamily:
      "Anyone worried about someone else's drinking or drug use is welcome, whether or not that person is getting help.",
    languageFilter: "Language",
    languageAny: "Any language (mine first)",
    languageMine: "Only my languages",
    languageNote:
      '"Only my languages" also keeps meetings that don\'t say which language they use.',
    yourLanguagesAre: (names) => `Your languages: ${names}.`,
    languageTitle: "Language spoken at this meeting",
    yourLanguage: "In a language you use",
    directions: "Directions",
    directionsGoogle: "Google Maps",
    directionsApple: "Apple Maps",
    directionsOsm: "OpenStreetMap",
    approximateNote:
      "The position on the map is approximate. Please confirm the address with the group.",
    viaReachout: (source) => `Listing from ${source}, compiled by Reachout`,
    noResultsFamily:
      "No friends-and-family meetings found here yet. Try a larger distance, or online meetings.",
    resultsNear: (place) => `Meetings near ${place}`,
    resultsNearYou: "Meetings near you",
    resultsOnline: "Online meetings",
    resultsCount: (count) =>
      count === 1 ? "1 meeting found" : `${count} meetings found`,
    resultsTruncated: (count) =>
      `Showing the nearest ${count}. Narrow the search to see others.`,
    noResults: "No meetings found. Try a larger distance or fewer filters.",
    noResultsTopic: (topic) =>
      `We don't have ${topic} meetings listed yet. We are adding more fellowships over time.`,
    showAllTopics: "Show all topics",
    placeNotFound: "We couldn't find that place. Try a nearby city.",
    searchUnavailable: "Meeting search is not available right now.",
    startPrompt:
      "Enter a city or address, or use your location, to find meetings near you.",
    browseOnline: "Browse online meetings",
    mapLabel: "Map of meeting locations",
    searchHere: "Search this area",
    away: (distance) => `${distance} away`,
    inPerson: "In person",
    online: "Online",
    hybrid: "In person and online",
    viewDetails: "Details",
    backToResults: "Back to results",
    joinOnline: "Join online",
    dialIn: "Dial in",
    timeZoneNote: (zone) =>
      `Times are shown in the meeting's own time zone (${zone}).`,
    confirmNote:
      "Meeting details can change. Please confirm with the group before you go.",
    listedFrom: (source) => `Listing from ${source}`,
    updated: (date) => `last updated ${date}`,
    minutes: (count) => `${count} min`,
    notes: "Notes",
    location: "Location",
    when: "When",
    meetingType: "Meeting type",
    notFound: "We couldn't find that meeting. It may have been removed.",
    mapAttribution: "Map data",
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
    sourcesHeading: "Where meeting information comes from",
    sourcesIntro:
      "Meeting listings come from public lists published by the fellowships and their regional service offices. Each meeting links back to its original list.",
    sources: [
      "Narcotics Anonymous meetings are read directly from the BMLT meeting servers run by NA regions around the world.",
      "Al-Anon, Nar-Anon and Gam-Anon meetings (for friends and family) are compiled by Reachout (reachout.kurtrasmussen.com) from the original lists.",
      "Details change, so please confirm with the group before you go.",
    ],
    independence:
      "Sober Way of Life is not affiliated with, and is not endorsed by, any fellowship or service organization.",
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
