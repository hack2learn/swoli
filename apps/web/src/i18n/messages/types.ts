import type { AddictionSlug, MeetingFormat } from "@swoli/db";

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
  finder: {
    placeLabel: string;
    placePlaceholder: string;
    search: string;
    useLocation: string;
    locating: string;
    locationFailed: string;
    distanceLabel: string;
    daysLabel: string;
    timeLabel: string;
    anyTime: string;
    morning: string;
    afternoon: string;
    evening: string;
    overnight: string;
    venueLabel: string;
    venueAny: string;
    venueInPerson: string;
    venueOnline: string;
    venueHybrid: string;
    formatsLabel: string;
    /** Short names, used on cards and detail pages. */
    formats: Record<MeetingFormat, string>;
    /** Longer names for "open" and "closed", used in the filter so people know who can come. */
    formatHints: Partial<Record<MeetingFormat, string>>;
    /** Explains labels that are estimates, shown as a tooltip. */
    formatTitles: Partial<Record<MeetingFormat, string>>;
    groupWho: string;
    groupWelcome: string;
    groupFormat: string;
    groupAccess: string;
    filters: string;
    forLabel: string;
    forRecovery: string;
    forFamily: string;
    audienceFamily: string;
    allAddictions: string;
    showDetails: string;
    howToJoin: string;
    howToJoinOnline: string;
    howToJoinInPerson: string;
    howToJoinFamily: string;
    languageFilter: string;
    languageAny: string;
    languageMine: string;
    languageNote: string;
    yourLanguagesAre: (names: string) => string;
    languageTitle: string;
    yourLanguage: string;
    directions: string;
    directionsGoogle: string;
    directionsApple: string;
    directionsOsm: string;
    approximateNote: string;
    viaReachout: (source: string) => string;
    noResultsFamily: string;
    resultsNear: (place: string) => string;
    resultsNearYou: string;
    resultsOnline: string;
    resultsCount: (count: number) => string;
    perPage: string;
    showingRange: (from: number, to: number, total: number) => string;
    previousPage: string;
    nextPage: string;
    pageLabel: (page: number) => string;
    paginationLabel: string;
    noResults: string;
    noResultsTopic: (topic: string) => string;
    showAllTopics: string;
    placeNotFound: string;
    searchUnavailable: string;
    startPrompt: string;
    browseOnline: string;
    mapLabel: string;
    searchHere: string;
    away: (distance: string) => string;
    inPerson: string;
    online: string;
    hybrid: string;
    viewDetails: string;
    backToResults: string;
    joinOnline: string;
    dialIn: string;
    timeZoneNote: (zone: string) => string;
    confirmNote: string;
    listedFrom: (source: string) => string;
    updated: (date: string) => string;
    minutes: (count: number) => string;
    notes: string;
    location: string;
    when: string;
    meetingType: string;
    notFound: string;
    mapAttribution: string;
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
    sourcesHeading: string;
    sourcesIntro: string;
    sources: string[];
    independence: string;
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
