import type { AddictionSlug, MeetingFormat } from "@swoli/db";
import type {
  ActivityAudience,
  ActivityCategory,
  ActivityOrgType,
  Borough,
} from "@swoli/resources";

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
    help: string;
    helpTitle: string;
    backToTop: string;
  };
  selectors: {
    addictionLabel: string;
    allTopics: string;
    languageLabel: string;
    apply: string;
  };
  display: {
    label: string;
    theme: string;
    system: string;
    light: string;
    dark: string;
    colorBlind: string;
    colorBlindHint: string;
    textSize: string;
    sizeDefault: string;
    sizeLarge: string;
    sizeLarger: string;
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
  events: {
    label: string;
    kinds: Record<
      "marathon" | "party" | "convention" | "workshop" | "social",
      string
    >;
    /** The chip that shows only events. */
    filter: string;
    count: (n: number) => string;
    cities: string;
    cost: string;
    meetingId: string;
    passcode: string;
    joinOnline: string;
    website: string;
    empty: string;
    mapLabel: string;
    confirm: string;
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
    favoriteMeetings: string;
    namedMeetings: (text: string) => string;
    seeAllNamed: (count: number) => string;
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
    worldMapLabel: string;
    heatMap: string;
    heatMapError: string;
    pinMap: string;
    areaMeetings: string;
    searchHere: string;
    away: (distance: string) => string;
    allTopicsHint: string;
    meetingsCount: (count: number) => string;
    meetingDetails: string;
    noMeetings: string;
    searchError: string;
    backToSearch: string;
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
  help: {
    title: string;
    lead: string;
    emergencyHeading: string;
    emergencyUnknown: string;
    callNumber: (number: string) => string;
    countryLabel: string;
    countryOther: string;
    countryApply: string;
    countryNote: string;
    countryGuessed: string;
    showingFor: (country: string) => string;
    crisisHeading: string;
    addictionHeading: string;
    noLocal: string;
    elsewhereHeading: string;
    elsewhereText: string;
    overdoseHeading: string;
    overdoseSigns: string;
    overdoseSteps: string;
    overdoseSource: (source: string) => string;
    overdoseMore: string;
    moreHeading: string;
    moreText: string;
    browseResources: string;
    disclaimer: string;
    checked: (date: string) => string;
    visit: string;
  };
  activities: {
    title: string;
    lead: string;
    searchLabel: string;
    searchPlaceholder: string;
    searchCityPlaceholder: (city: string) => string;
    search: string;
    cities: string;
    cityCount: (count: number) => string;
    viewCity: (city: string) => string;
    worldMapLabel: string;
    mapLabelFor: (city: string) => string;
    onTheMap: string;
    acrossCity: string;
    checked: (date: string) => string;
    free: string;
    suggested: string;
    varies: string;
    aboutPrice: (amount: string) => string;
    fromPrice: (amount: string) => string;
    perMonth: string;
    filters: string;
    all: string;
    events: string;
    allCosts: string;
    allBoroughs: string;
    allAreas: string;
    showAlcohol: string;
    category: string;
    cost: string;
    borough: string;
    area: string;
    clearAll: string;
    categories: Record<ActivityCategory, string>;
    costUnder: (max: string) => string;
    costBetween: (min: string, max: string) => string;
    costOver: (min: string) => string;
    costs: Record<"free" | "under-25" | "25-to-75" | "over-75", string>;
    boroughs: Record<Borough, string>;
    orgTypes: Record<ActivityOrgType, string>;
    audiences: Record<ActivityAudience, string>;
    noResults: string;
    noResultsText: string;
    backToWorld: string;
    backToCity: (city: string) => string;
    useLocation: string;
    locating: string;
    locatingNearby: string;
    locationFailedNearby: string;
    locationFailed: string;
    nearYou: (city: string, distance: string) => string;
    noCityNear: string;
    sortedByDistance: string;
    guideOrder: string;
    clearNearby: string;
    away: (distance: string) => string;
    km: string;
    mapKeyMissing: string;
    skipToResults: string;
    verifiedNote: string;
    pricesNote: string;
    externalNote: string;
    addNote: string;
    visitSite: string;
    seeDetails: string;
    suggestCity: string;
  };
  library: {
    helpBannerTitle: string;
    helpBannerText: string;
    helpBannerLink: string;
    readingsHeading: string;
    generalReadingHeading: string;
    generalReadingMore: string;
    generalReadingLess: string;
    readingsText: string;
    readNow: string;
    filtersHeading: string;
    countryLabel: string;
    anyCountry: string;
    languageLabel: string;
    anyLanguage: string;
    audienceLabel: string;
    audienceAny: string;
    audienceRecovery: string;
    audienceFamily: string;
    showingFor: (topic: string) => string;
    showingAll: string;
    apply: string;
    empty: string;
    sectionHelplines: string;
    sectionHelplinesText: string;
    sectionTreatment: string;
    sectionTreatmentText: string;
    sectionProgram: string;
    sectionProgramText: string;
    sectionLiterature: string;
    sectionLiteratureText: string;
    sectionDaily: string;
    sectionDailyText: string;
    categoriesHeading: string;
    allResources: string;
    jumpTo: string;
    count: (n: number) => string;
    nothingYet: string;
    passageFrom: (section: string) => string;
    readBook: string;
    moreReadings: string;
    moreReadingsText: string;
    sectionTool: string;
    sectionToolText: string;
    sectionGuide: string;
    sectionGuideText: string;
    sectionHarm: string;
    sectionHarmText: string;
    origin: Record<
      "fellowship" | "government" | "nonprofit" | "university" | "independent",
      string
    >;
    originTitle: Record<
      "fellowship" | "government" | "nonprofit" | "university" | "independent",
      string
    >;
    access: Record<"free" | "paid" | "audio" | "sign" | "app", string>;
    worldwide: string;
    credit: string;
    healthTitle: string;
    healthText: string;
    healthCredit: string;
    healthReadOriginal: string;
    healthUpdated: (date: string) => string;
    healthAlsoCalled: string;
    healthNotAdvice: string;
    healthEmpty: string;
    healthBack: string;
    copingTitle: string;
    copingText: string;
    copingGuides: string;
    copingTherapies: string;
    copingTherapiesText: string;
    copingReadMore: (source: string) => string;
    copingBack: string;
    copingNotAdvice: string;
    copingCrisis: string;
    copingCrisisLink: string;
    copingDraft: string;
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
    feedbackLink: string;
  };
  feedback: {
    title: string;
    lead: string;
    message: string;
    email: string;
    emailHint: string;
    send: string;
    sending: string;
    close: string;
    privacy: string;
    sentTitle: string;
    sentLead: string;
    errors: {
      message: string;
      email: string;
      captcha: string;
      generic: string;
    };
  };
  votes: {
    up: string;
    down: string;
    score: (n: number) => string;
    signInToVote: string;
  };
  account: {
    saveMeeting: string;
    unsaveMeeting: string;
    saveEvent: string;
    unsaveEvent: string;
    signIn: string;
    signUp: string;
    signOut: string;
    account: string;
    username: string;
    usernameHint: string;
    password: string;
    passwordHint: string;
    newPassword: string;
    createAccount: string;
    haveAccount: string;
    noAccount: string;
    forgot: string;
    recoverTitle: string;
    recoverLead: string;
    recoveryCode: string;
    resetPassword: string;
    signedInAs: (name: string) => string;
    privacy: string;
    soberDate: string;
    soberDateHint: string;
    saveSoberDate: string;
    removeSoberDate: string;
    noRecoveryWarning: string;
    codesTitle: string;
    codesLead: string;
    codesDone: string;
    newCodes: string;
    deleteTitle: string;
    deleteLead: string;
    deleteButton: string;
    errors: {
      soberDate: string;
      username: string;
      password: string;
      taken: string;
      credentials: string;
      recovery: string;
      tooMany: string;
      captcha: string;
      generic: string;
    };
  };
}
