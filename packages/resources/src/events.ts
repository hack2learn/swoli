import type { AddictionSlug } from "@swoli/db";
import type { LocalizedText } from "./types.ts";
import type { Borough } from "./activities.ts";

export type EventKind =
  "marathon" | "party" | "convention" | "workshop" | "social";

export interface SoberEvent {
  slug: string;
  kind: EventKind;
  /** Absent = relevant to every topic. */
  topic?: AddictionSlug;
  /** IANA time zone of the event. */
  timezone: string;
  /** An `ActivityCity` slug. */
  city: string;
  name: LocalizedText;
  organization: string;
  /** ISO time with offset. */
  start: string;
  /** ISO time with offset; the event is hidden from this instant. */
  end: string;
  /** Hand-written, so no date formatting on either client. */
  when: LocalizedText;
  summary?: LocalizedText;
  /** Omitted when the source states none. */
  cost?: LocalizedText;
  place?: { name: string; address: string; lat: number; lng: number };
  /** Set for events in a New York City borough, from the address when imported. */
  borough?: Borough;
  online?: { url: string; meetingId: string; passcode?: string };
  /** Online, with no join details here. */
  isOnline?: boolean;
  /** The source flyer or ticket page. */
  url: string;
}

const NYI = "https://www.nyintergroup.org/wp-content/uploads/2026";
const BKI =
  "https://brooklynintergroup.org/brooklyn/wp-content/uploads/2026/12";

const nassau = {
  city: "new-york",
  topic: "alcohol",
  timezone: "America/New_York",
  kind: "marathon",
  organization: "Nassau Intergroup",
  summary: {
    en: "Meetings on the hour, light refreshments, wheelchair accessible.",
    es: "Reuniones cada hora en punto, refrigerios ligeros, acceso para silla de ruedas.",
  },
  place: {
    name: "Nassau Intergroup",
    address: "361 Hempstead Turnpike, West Hempstead, NY 11552",
    lat: 40.704802,
    lng: -73.652582,
  },
  online: {
    url: "https://zoom.us/j/5546705146",
    meetingId: "554 670 5146",
    passcode: "870607",
  },
  url: `${NYI}/11/Nassau-791x1024.png`,
} as const;

const midnite = {
  city: "new-york",
  topic: "alcohol",
  timezone: "America/New_York",
  kind: "marathon",
  organization: "Midnite Virtual Group",
  summary: {
    en: "24 hours of online meetings, every 2 hours on the even hours, with fellowship in between.",
    es: "24 horas de reuniones en línea, cada 2 horas en las horas pares, con convivencia entre ellas.",
  },
  online: {
    url: "https://us06web.zoom.us/j/9119447298",
    meetingId: "911 944 7298",
  },
  url: "https://www.midnitevirtual.com/bulletin-board",
} as const;

const greenwood = {
  city: "new-york",
  borough: "brooklyn",
  topic: "alcohol",
  timezone: "America/New_York",
  kind: "marathon",
  organization: "Greenwood Group and District 412",
  summary: {
    en: "Open AA meetings every hour, with food.",
    es: "Reuniones abiertas de AA cada hora, con comida.",
  },
  place: {
    name: "Greenwood Group",
    address: "367 20th Street, Brooklyn, NY 11215",
    lat: 40.659449,
    lng: -73.988568,
  },
} as const;

/** Dated events, kept apart from `ACTIVITIES` so that they can expire. */
export const EVENTS: readonly SoberEvent[] = [
  {
    slug: "ofh-christmas-alkathon",
    kind: "marathon",
    city: "new-york",
    topic: "alcohol",
    timezone: "America/New_York",
    name: {
      en: "Christmas Day Alkathon",
      es: "Alkathon del día de Navidad",
    },
    organization: "Our Father's House",
    start: "2026-12-25T09:00:00-05:00",
    end: "2026-12-25T17:00:00-05:00",
    when: { en: "Fri Dec 25, 9am–5pm", es: "Vie 25 dic, 9:00–17:00" },
    summary: {
      en: "The group's 52nd anniversary, with food, fun and fellowship.",
      es: "52.º aniversario del grupo, con comida, diversión y compañerismo.",
    },
    cost: { en: "Donations needed", es: "Se necesitan donaciones" },
    borough: "brooklyn",
    place: {
      name: "Holy Rosary Church",
      address: "139 Chauncey Street, Brooklyn, NY 11233",
      lat: 40.680542,
      lng: -73.929951,
    },
    url: `${NYI}/12/OFH-XMAS-ALCATHON-PG-1-1024x768.jpg`,
  },
  {
    slug: "hastings-holiday-marathon",
    kind: "marathon",
    city: "new-york",
    topic: "alcohol",
    timezone: "America/New_York",
    name: { en: "Holiday Marathon", es: "Maratón navideño" },
    organization: "Hastings Lighten Up",
    start: "2026-12-25T09:30:00-05:00",
    end: "2026-12-25T20:00:00-05:00",
    when: { en: "Fri Dec 25, 9:30am–8pm", es: "Vie 25 dic, 9:30–20:00" },
    summary: {
      en: "Meetings all day, with food. Park at FoodTown, cross the street and take the stairs.",
      es: "Reuniones todo el día, con comida. Estaciona en FoodTown, cruza la calle y sube las escaleras.",
    },
    place: {
      name: "Grace Episcopal Church, Parish Hall",
      address: "78 Main Street, Hastings-on-Hudson, NY 10706",
      lat: 40.99438,
      lng: -73.878757,
    },
    url: `${NYI}/11/HLU-marathon-flyer-2026-791x1024.png`,
  },
  {
    slug: "mamaroneck-alcathon",
    kind: "marathon",
    city: "new-york",
    topic: "alcohol",
    timezone: "America/New_York",
    name: { en: "Holiday Alcathon", es: "Alcathon navideño" },
    organization: "Mamaroneck Group",
    start: "2026-12-24T22:00:00-05:00",
    end: "2026-12-25T11:00:00-05:00",
    when: {
      en: "Dec 24, 10pm–2am and Dec 25, 8–11am",
      es: "24 dic, 22:00–2:00 y 25 dic, 8:00–11:00",
    },
    summary: {
      en: "Food, fellowship and fun.",
      es: "Comida, compañerismo y diversión.",
    },
    place: {
      name: "St. John's Episcopal Church",
      address: "4 W. Fountain Square, Larchmont, NY 10539",
      lat: 40.919741,
      lng: -73.749686,
    },
    url: `${NYI}/11/Mamaroneck_Alcathon_2026.pdf`,
  },
  {
    ...nassau,
    slug: "nassau-christmas-alkathon",
    name: { en: "Christmas Alkathon", es: "Alkathon de Navidad" },
    start: "2026-12-24T17:00:00-05:00",
    end: "2026-12-25T23:00:00-05:00",
    when: {
      en: "Dec 24, 5pm to Dec 25, last meeting 10pm",
      es: "Del 24 dic a las 17:00 al 25 dic, última reunión 22:00",
    },
  },
  {
    ...nassau,
    slug: "nassau-new-year-alkathon",
    name: { en: "New Year's Alkathon", es: "Alkathon de Año Nuevo" },
    start: "2026-12-31T17:00:00-05:00",
    end: "2027-01-01T23:00:00-05:00",
    when: {
      en: "Dec 31, 5pm to Jan 1, last meeting 10pm",
      es: "Del 31 dic a las 17:00 al 1 ene, última reunión 22:00",
    },
  },
  {
    slug: "turn-it-over-alkathon",
    kind: "marathon",
    city: "new-york",
    topic: "alcohol",
    timezone: "America/New_York",
    name: {
      en: "Christmas Alkathon (online)",
      es: "Alkathon de Navidad (en línea)",
    },
    organization: "Turn It Over Group",
    start: "2026-12-25T12:00:00-05:00",
    end: "2026-12-25T20:00:00-05:00",
    when: {
      en: "Fri Dec 25, noon–8pm ET",
      es: "Vie 25 dic, 12:00–20:00 (hora del Este)",
    },
    summary: {
      en: "Meetings every hour. All are welcome.",
      es: "Reuniones cada hora. Todas las personas son bienvenidas.",
    },
    online: {
      url: "https://zoom.us/j/96775962804",
      meetingId: "967 7596 2804",
    },
    url: `${NYI}/12/IMG_20261211_162611-764x1024.jpg`,
  },
  {
    ...midnite,
    slug: "midnite-christmas-alcathon",
    name: {
      en: "Christmas Day Alcathon (online)",
      es: "Alcathon del día de Navidad (en línea)",
    },
    start: "2026-12-25T00:00:00-05:00",
    end: "2026-12-26T00:00:00-05:00",
    when: {
      en: "Fri Dec 25, all 24 hours from midnight ET",
      es: "Vie 25 dic, las 24 horas desde la medianoche (hora del Este)",
    },
  },
  {
    ...midnite,
    slug: "midnite-new-year-alcathon",
    name: {
      en: "New Year's Day Alcathon (online)",
      es: "Alcathon de Año Nuevo (en línea)",
    },
    start: "2027-01-01T00:00:00-05:00",
    end: "2027-01-02T00:00:00-05:00",
    when: {
      en: "Fri Jan 1, all 24 hours from midnight ET",
      es: "Vie 1 ene, las 24 horas desde la medianoche (hora del Este)",
    },
  },
  {
    ...greenwood,
    slug: "greenwood-christmas-alcathon",
    name: { en: "Holiday Alcathon", es: "Alcathon navideño" },
    start: "2026-12-25T08:00:00-05:00",
    end: "2026-12-25T22:00:00-05:00",
    when: {
      en: "Fri Dec 25, 8am, last meeting 9pm",
      es: "Vie 25 dic, desde las 8:00, última reunión 21:00",
    },
    url: `${BKI}/Holiday-Alcathon.jpg`,
  },
  {
    ...greenwood,
    slug: "greenwood-new-year-alcathon",
    name: { en: "New Year's Day Alcathon", es: "Alcathon de Año Nuevo" },
    start: "2027-01-01T08:00:00-05:00",
    end: "2027-01-01T22:00:00-05:00",
    when: {
      en: "Fri Jan 1, 8am, last meeting 9pm",
      es: "Vie 1 ene, desde las 8:00, última reunión 21:00",
    },
    url: `${BKI}/NYD-Alcathon.jpg`,
  },
  {
    borough: "manhattan",
    slug: "soho-new-years-eve-dance",
    kind: "party",
    city: "new-york",
    topic: "alcohol",
    timezone: "America/New_York",
    name: { en: "New Year's Eve Dance", es: "Baile de Nochevieja" },
    organization: "The SoHo Group & NYCYPAA",
    start: "2026-12-31T19:00:00-05:00",
    end: "2027-01-01T01:00:00-05:00",
    when: {
      en: "Thu Dec 31: speakers 7pm, dance 8:30pm–1am",
      es: "Jue 31 dic: oradores 19:00, baile 20:30–1:00",
    },
    summary: {
      en: "A sober dance with a DJ. Food for ticket holders.",
      es: "Baile sin alcohol con DJ. Comida para quienes tengan entrada.",
    },
    cost: {
      en: "$23.18; if money is a problem, email sohogroupaa@gmail.com",
      es: "$23.18; si el dinero es un problema, escribe a sohogroupaa@gmail.com",
    },
    place: {
      name: "St. Anthony's Event Space",
      address: "155 Sullivan Street, New York, NY 10012",
      lat: 40.727273,
      lng: -74.001582,
    },
    url: "https://www.eventbrite.com/e/new-years-eve-dance-presented-by-the-soho-group-nycypaa-tickets-2005111773290",
  },
  {
    borough: "manhattan",
    slug: "maze-new-years-eve",
    kind: "party",
    city: "new-york",
    timezone: "America/New_York",
    name: {
      en: "Alcohol-Free New Year's Eve",
      es: "Nochevieja sin alcohol",
    },
    organization: "The Maze NYC",
    start: "2026-12-31T20:00:00-05:00",
    end: "2027-01-01T00:30:00-05:00",
    when: { en: "Thu Dec 31, 8pm–12:30am", es: "Jue 31 dic, 20:00–0:30" },
    summary: {
      en: "Five-course dinner, alcohol-free cocktails and a midnight toast. Festive cocktail attire.",
      es: "Cena de cinco tiempos, cócteles sin alcohol y brindis de medianoche. Vestimenta de cóctel festiva.",
    },
    cost: { en: "$225; $195 for members", es: "$225; $195 para miembros" },
    place: {
      name: "The Maze",
      address: "43 W 24th St, New York, NY 10010",
      lat: 40.743376,
      lng: -73.991295,
    },
    url: "https://luma.com/tv726g5n",
  },
];

/** Events not yet ended, soonest first. */
export function upcomingEvents(
  events: readonly SoberEvent[],
  now = new Date(),
): SoberEvent[] {
  return events
    .filter((e) => Date.parse(e.end) > now.getTime())
    .sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
}

/** NYC postal-code prefix to borough; Nassau (115) and other places have no entry. */
const BOROUGH_BY_ZIP_PREFIX: Partial<Record<string, Borough>> = {
  "100": "manhattan",
  "101": "manhattan",
  "102": "manhattan",
  "103": "staten-island",
  "104": "bronx",
  "110": "queens",
  "111": "queens",
  "112": "brooklyn",
  "113": "queens",
  "114": "queens",
  "116": "queens",
};

/** The NYC borough an address is in, from its postal code; undefined outside the five boroughs. */
export function boroughOf(
  address: string | null | undefined,
): Borough | undefined {
  const zip = address?.match(/\b\d{5}\b(?!.*\b\d{5}\b)/)?.[0];
  return zip ? BOROUGH_BY_ZIP_PREFIX[zip.slice(0, 3)] : undefined;
}

/** Whether an event belongs under the chosen topic (none chosen = all). */
export const forTopic = (e: SoberEvent, topic: string | null) =>
  !topic || !e.topic || e.topic === topic;
