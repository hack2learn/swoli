import type { LocalizedText } from "./types.ts";

/**
 * Curated sober activities, city by city. This is a public guide, not a live event feed: every entry links to
 * the organiser's own page, and the `verified` date says when we last checked it. Prices are approximate and
 * change, so they are always shown with that caveat.
 *
 * Entries are seeds for the site. In Phase 3, logged-in people will be able to add their own activities.
 */

export const ACTIVITY_CATEGORIES = [
  "active",
  "social",
  "culture",
  "outdoors",
  "volunteering",
] as const;

export type ActivityCategory = (typeof ACTIVITY_CATEGORIES)[number];

export const ACTIVITY_ORG_TYPES = [
  "nonprofit",
  "government",
  "community",
  "commercial",
] as const;

/** Who runs an activity. Commercial venues are allowed, but are always labelled as such. */
export type ActivityOrgType = (typeof ACTIVITY_ORG_TYPES)[number];

export type Borough =
  "manhattan" | "brooklyn" | "queens" | "bronx" | "staten-island";

export type ActivityAudience =
  "18-plus" | "young-adults" | "wheelchair" | "spanish";

/**
 * What it costs. `amount` is in the city's own currency (US dollars for New York City). `about` and `from`
 * make the badge read "≈ $49" or "From $25"; `unit: "month"` adds "/month".
 */
export type ActivityPrice =
  | { kind: "free" }
  | {
      kind: "amount";
      amount: number;
      prefix: "exact" | "about" | "from";
      unit?: "visit" | "month";
    }
  | { kind: "varies" };

export type ActivityPriceBand =
  "free" | "under-25" | "25-to-75" | "over-75" | "varies";

export interface ActivityCity {
  /** Used in the address: /activities/<slug>. */
  slug: string;
  name: LocalizedText;
  country: string;
  /** ISO 3166-1 alpha-2. */
  countryCode: string;
  /** Map centre [longitude, latitude] and zoom for the city view. */
  center: [number, number];
  zoom: number;
  summary: LocalizedText;
  /** The day the city's entries were last checked (YYYY-MM-DD). */
  verified: string;
}

export interface Activity {
  /** Stable, lower-case, unique. */
  slug: string;
  /** The city slug this belongs to. */
  city: string;
  name: LocalizedText;
  organization: string;
  orgType: ActivityOrgType;
  category: ActivityCategory;
  summary: LocalizedText;
  /** Street address, when it has one fixed home. */
  address?: string;
  /** A short "where" line when there is no single address, for example "Branches across Brooklyn". */
  where?: LocalizedText;
  neighbourhood?: string;
  borough?: Borough;
  /** True when the activity has no single venue (several branches, pop-ups, or a touring event). */
  citywide?: boolean;
  /** Set for activities with one fixed home; used for the map pin. */
  lat?: number;
  lng?: number;
  price: ActivityPrice;
  audience?: ActivityAudience[];
  /** The organiser's own page. We link to it; we never copy its text. */
  url: string;
  /** Who publishes the page, shown on the card. */
  source: string;
  /** Cost details, eligibility, season or anything else worth knowing before going. */
  note?: LocalizedText;
  /** The day this entry was last checked against its official source (YYYY-MM-DD). */
  verified: string;
}

export const ACTIVITY_CITIES: readonly ActivityCity[] = [
  {
    slug: "new-york",
    name: { en: "New York City", es: "Nueva York" },
    country: "United States",
    countryCode: "US",
    center: [-73.98, 40.74],
    zoom: 10.2,
    summary: {
      en: "Free classes, sober social clubs, peer recovery centres and alcohol-free nights out across the five boroughs.",
      es: "Clases gratuitas, clubes sociales sobrios, centros de recuperación entre pares y noches sin alcohol en los cinco distritos.",
    },
    verified: "2026-12-10",
  },
];

const CHECKED = "2026-12-10";

export const ACTIVITIES: readonly Activity[] = [
  // Active
  {
    slug: "the-phoenix-nyc",
    city: "new-york",
    name: { en: "The Phoenix NYC", es: "The Phoenix NYC" },
    organization: "The Phoenix",
    orgType: "nonprofit",
    category: "active",
    summary: {
      en: "Free fitness, rock climbing, yoga, runs and sober dance parties across all five boroughs.",
      es: "Ejercicio, escalada, yoga, carreras y fiestas sin alcohol gratuitas en los cinco distritos.",
    },
    where: { en: "All five boroughs", es: "Los cinco distritos" },
    citywide: true,
    price: { kind: "free" },
    audience: ["18-plus"],
    url: "https://thephoenix.org/NYC",
    source: "The Phoenix",
    note: {
      en: "Open to anyone 18 or over with at least 48 hours of sobriety. Register through their free NewForm app.",
      es: "Abierto a mayores de 18 años con al menos 48 horas de sobriedad. Regístrate en su aplicación gratuita NewForm.",
    },
    verified: CHECKED,
  },
  {
    slug: "sober-active-nyc",
    city: "new-york",
    name: { en: "Sober Active NYC", es: "Sober Active NYC" },
    organization: "Sober Active NYC",
    orgType: "community",
    category: "active",
    summary: {
      en: "Free workouts in city parks, plus paddle-boarding and other one-off adventures for people in recovery.",
      es: "Entrenamientos gratuitos en parques de la ciudad, además de paddle surf y otras aventuras para personas en recuperación.",
    },
    where: { en: "Parks across the city", es: "Parques de toda la ciudad" },
    citywide: true,
    price: { kind: "free" },
    url: "https://www.soberactivenyc.org/",
    source: "Sober Active NYC",
    verified: CHECKED,
  },
  {
    slug: "nyc-parks-fitness",
    city: "new-york",
    name: {
      en: "NYC Parks free fitness",
      es: "Ejercicio gratuito de NYC Parks",
    },
    organization: "NYC Parks",
    orgType: "government",
    category: "active",
    summary: {
      en: "Thousands of free fitness classes each season: yoga, dance, strength, walking and more.",
      es: "Miles de clases de ejercicio gratuitas cada temporada: yoga, baile, fuerza, caminatas y más.",
    },
    where: {
      en: "Parks and libraries citywide",
      es: "Parques y bibliotecas de toda la ciudad",
    },
    citywide: true,
    price: { kind: "free" },
    url: "https://www.nycgovparks.org/events/fitness",
    source: "NYC Parks",
    verified: CHECKED,
  },
  {
    slug: "bryant-park-yoga",
    city: "new-york",
    name: { en: "Bryant Park yoga", es: "Yoga en Bryant Park" },
    organization: "Bryant Park Corporation",
    orgType: "nonprofit",
    category: "active",
    summary: {
      en: "Free outdoor yoga on the lawn and terrace in summer. Bring a mat and register for each class.",
      es: "Yoga al aire libre gratuito en el césped y la terraza en verano. Trae una esterilla y regístrate para cada clase.",
    },
    address: "Bryant Park, New York, NY 10036",
    neighbourhood: "Midtown",
    borough: "manhattan",
    lat: 40.75484,
    lng: -73.98411,
    price: { kind: "free" },
    url: "https://bryantpark.org/activities/yoga",
    source: "Bryant Park Corporation",
    note: {
      en: "Summer only, usually late May to mid-September.",
      es: "Solo en verano, normalmente desde finales de mayo hasta mediados de septiembre.",
    },
    verified: CHECKED,
  },

  // Social
  {
    slug: "bigvision-309",
    city: "new-york",
    name: {
      en: "Bigvision Community (309 Social Club)",
      es: "Bigvision Community (309 Social Club)",
    },
    organization: "Bigvision Community",
    orgType: "nonprofit",
    category: "social",
    summary: {
      en: "A sober arts and community space in Midtown with workshops, events, a lounge and a members' club for young adults.",
      es: "Un espacio sobrio de arte y comunidad en Midtown con talleres, eventos, una sala y un club de miembros para adultos jóvenes.",
    },
    address: "309 E 49th St, New York, NY 10017",
    neighbourhood: "Midtown",
    borough: "manhattan",
    lat: 40.75419,
    lng: -73.96816,
    price: { kind: "amount", amount: 49, prefix: "about", unit: "month" },
    audience: ["young-adults"],
    url: "https://www.bigvision.nyc/calendar",
    source: "Bigvision Community",
    note: {
      en: "Membership is $49 a month or $499 a year. Check the calendar for events open to non-members.",
      es: "La membresía cuesta 49 $ al mes o 499 $ al año. Consulta el calendario para eventos abiertos a quienes no son miembros.",
    },
    verified: CHECKED,
  },
  {
    slug: "sober-and-curious-ny",
    city: "new-york",
    name: { en: "Sober & Curious NY", es: "Sober & Curious NY" },
    organization: "Sober & Curious NY",
    orgType: "community",
    category: "social",
    summary: {
      en: "Alcohol-free walks, social gatherings and meetups around the city, not tied to any recovery programme.",
      es: "Caminatas sin alcohol, reuniones sociales y encuentros por la ciudad, sin vínculo con ningún programa de recuperación.",
    },
    where: { en: "Locations vary", es: "Lugares variables" },
    citywide: true,
    price: { kind: "free" },
    url: "https://www.meetup.com/sober-curious-nyc/",
    source: "Meetup",
    note: {
      en: "Runs through Meetup; a free Meetup account is needed to RSVP.",
      es: "Se organiza en Meetup; necesitas una cuenta gratuita de Meetup para confirmar tu asistencia.",
    },
    verified: CHECKED,
  },
  {
    slug: "the-maze",
    city: "new-york",
    name: { en: "The Maze", es: "The Maze" },
    organization: "The Maze",
    orgType: "commercial",
    category: "social",
    summary: {
      en: "An alcohol-free members' club and restaurant in Flatiron with dinners, talks, listening rooms and member nights.",
      es: "Un club de miembros y restaurante sin alcohol en Flatiron con cenas, charlas, sesiones de escucha y noches para miembros.",
    },
    address: "43 W 24th St, New York, NY 10010",
    neighbourhood: "Flatiron",
    borough: "manhattan",
    lat: 40.7433,
    lng: -73.99137,
    price: { kind: "varies" },
    url: "https://themazenyc.com/",
    source: "The Maze",
    note: {
      en: "Membership is required for some events; check before you go.",
      es: "Algunos eventos requieren membresía; compruébalo antes de ir.",
    },
    verified: CHECKED,
  },
  {
    slug: "daybreaker-nyc",
    city: "new-york",
    name: { en: "Daybreaker NYC", es: "Daybreaker NYC" },
    organization: "Daybreaker",
    orgType: "commercial",
    category: "social",
    summary: {
      en: "Early-morning sober dance parties and larger one-off festivals in New York and other cities.",
      es: "Fiestas de baile sobrias por la mañana y festivales especiales en Nueva York y otras ciudades.",
    },
    where: { en: "Venues vary", es: "Lugares variables" },
    citywide: true,
    price: { kind: "varies" },
    url: "https://www.daybreaker.com/",
    source: "Daybreaker",
    note: {
      en: "Tickets and venues vary by event.",
      es: "Las entradas y los lugares cambian según el evento.",
    },
    verified: CHECKED,
  },
  {
    slug: "reprieve",
    city: "new-york",
    name: { en: "Reprieve", es: "Reprieve" },
    organization: "Reprieve",
    orgType: "commercial",
    category: "social",
    summary: {
      en: "A Brooklyn sober dance party: club nights with no alcohol or drugs.",
      es: "Una fiesta de baile sobria en Brooklyn: noches de club sin alcohol ni drogas.",
    },
    where: { en: "Venues vary", es: "Lugares variables" },
    citywide: true,
    price: { kind: "varies" },
    url: "https://www.reprieveparty.com/",
    source: "Reprieve",
    note: {
      en: "Check their site for the next date and venue.",
      es: "Consulta su sitio para la próxima fecha y lugar.",
    },
    verified: CHECKED,
  },
  {
    slug: "next-step-recovery-center",
    city: "new-york",
    name: {
      en: "Next Step Resource & Recovery Center",
      es: "Next Step Resource & Recovery Center",
    },
    organization: "Community Health Action of Staten Island (CHASI)",
    orgType: "nonprofit",
    category: "social",
    summary: {
      en: "A free peer recovery center in Staten Island with movie nights, relapse-prevention groups and social events.",
      es: "Un centro gratuito de recuperación entre pares en Staten Island con noches de cine, grupos de prevención de recaídas y eventos sociales.",
    },
    address: "56 Bay St, Staten Island, NY 10301",
    neighbourhood: "St. George",
    borough: "staten-island",
    lat: 40.64072,
    lng: -74.07591,
    price: { kind: "free" },
    url: "https://chasiny.org/events/",
    source: "CHASI",
    verified: CHECKED,
  },
  {
    slug: "brooklyn-community-recovery-center",
    city: "new-york",
    name: {
      en: "Brooklyn Community Recovery Center",
      es: "Brooklyn Community Recovery Center",
    },
    organization: "Phoenix House",
    orgType: "nonprofit",
    category: "social",
    summary: {
      en: "A free peer-driven recovery center in Bedford-Stuyvesant with groups, coaching and community events.",
      es: "Un centro gratuito de recuperación entre pares en Bedford-Stuyvesant con grupos, acompañamiento y eventos comunitarios.",
    },
    address: "20 New York Ave, Brooklyn, NY 11216",
    neighbourhood: "Bedford-Stuyvesant",
    borough: "brooklyn",
    lat: 40.67973,
    lng: -73.94693,
    price: { kind: "free" },
    url: "https://phoenixhouseny.org/our-programs/brooklyn-community-recovery-center/",
    source: "Phoenix House",
    verified: CHECKED,
  },

  // Culture
  {
    slug: "free-museums-nyc",
    city: "new-york",
    name: {
      en: "Free and pay-what-you-wish museums",
      es: "Museos gratuitos y de pago voluntario",
    },
    organization: "NYC Department of Cultural Affairs",
    orgType: "government",
    category: "culture",
    summary: {
      en: "The city's official list of museums with free or pay-what-you-wish admission, from the Met to the Brooklyn Museum.",
      es: "La lista oficial de la ciudad de museos con entrada gratuita o de pago voluntario, desde el Met hasta el Brooklyn Museum.",
    },
    where: { en: "Museums citywide", es: "Museos de toda la ciudad" },
    citywide: true,
    price: { kind: "free" },
    url: "https://www.nyc.gov/site/dcla/resources/free-and-suggested-admission.page",
    source: "NYC Department of Cultural Affairs",
    note: {
      en: "Some museums are always free; others are pay-what-you-wish for New York residents. Bring ID.",
      es: "Algunos museos son siempre gratuitos; otros son de pago voluntario para residentes de Nueva York. Lleva identificación.",
    },
    verified: CHECKED,
  },
  {
    slug: "nypl-events",
    city: "new-york",
    name: {
      en: "New York Public Library events",
      es: "Eventos de la Biblioteca Pública de Nueva York",
    },
    organization: "New York Public Library",
    orgType: "nonprofit",
    category: "culture",
    summary: {
      en: "Thousands of free talks, classes, book clubs and exhibitions a year across 92 branches.",
      es: "Miles de charlas, clases, clubes de lectura y exposiciones gratuitas al año en 92 sucursales.",
    },
    where: {
      en: "Manhattan, the Bronx and Staten Island",
      es: "Manhattan, el Bronx y Staten Island",
    },
    citywide: true,
    price: { kind: "free" },
    url: "https://www.nypl.org/events",
    source: "New York Public Library",
    verified: CHECKED,
  },
  {
    slug: "brooklyn-public-library",
    city: "new-york",
    name: {
      en: "Brooklyn Public Library events",
      es: "Eventos de la Biblioteca Pública de Brooklyn",
    },
    organization: "Brooklyn Public Library",
    orgType: "nonprofit",
    category: "culture",
    summary: {
      en: "Free events, classes and book clubs across Brooklyn's neighbourhood branches.",
      es: "Eventos, clases y clubes de lectura gratuitos en las sucursales de los barrios de Brooklyn.",
    },
    where: {
      en: "Branches across Brooklyn",
      es: "Sucursales de todo Brooklyn",
    },
    borough: "brooklyn",
    citywide: true,
    price: { kind: "free" },
    url: "https://www.bklynlibrary.org/events",
    source: "Brooklyn Public Library",
    verified: CHECKED,
  },
  {
    slug: "queens-public-library",
    city: "new-york",
    name: {
      en: "Queens Public Library events",
      es: "Eventos de la Biblioteca Pública de Queens",
    },
    organization: "Queens Public Library",
    orgType: "nonprofit",
    category: "culture",
    summary: {
      en: "Free events, classes and book clubs across Queens' neighbourhood branches.",
      es: "Eventos, clases y clubes de lectura gratuitos en las sucursales de los barrios de Queens.",
    },
    where: { en: "Branches across Queens", es: "Sucursales de todo Queens" },
    borough: "queens",
    citywide: true,
    price: { kind: "free" },
    url: "https://www.queenslibrary.org/events",
    source: "Queens Public Library",
    verified: CHECKED,
  },
  {
    slug: "summerstage",
    city: "new-york",
    name: { en: "SummerStage", es: "SummerStage" },
    organization: "City Parks Foundation",
    orgType: "nonprofit",
    category: "culture",
    summary: {
      en: "Free concerts and performances in parks across the five boroughs each summer.",
      es: "Conciertos y espectáculos gratuitos en parques de los cinco distritos cada verano.",
    },
    where: { en: "Parks citywide", es: "Parques de toda la ciudad" },
    citywide: true,
    price: { kind: "free" },
    url: "https://cityparksfoundation.org/summerstage/",
    source: "City Parks Foundation",
    note: {
      en: "Summer season; check the lineup for dates and parks.",
      es: "Temporada de verano; consulta el programa para fechas y parques.",
    },
    verified: CHECKED,
  },

  // Outdoors
  {
    slug: "central-park-tours",
    city: "new-york",
    name: {
      en: "Central Park free tours",
      es: "Visitas gratuitas a Central Park",
    },
    organization: "Central Park Conservancy",
    orgType: "nonprofit",
    category: "outdoors",
    summary: {
      en: "Free guided walks and tours of Central Park, plus self-guided maps for birdwatching, running and exploring.",
      es: "Caminatas y visitas guiadas gratuitas por Central Park, además de mapas para observar aves, correr y explorar por tu cuenta.",
    },
    address: "Central Park, New York, NY",
    neighbourhood: "Central Park",
    borough: "manhattan",
    lat: 40.78392,
    lng: -73.96584,
    price: { kind: "free" },
    url: "https://www.centralparknyc.org/activities/tours",
    source: "Central Park Conservancy",
    verified: CHECKED,
  },
  {
    slug: "prospect-park-events",
    city: "new-york",
    name: { en: "Prospect Park events", es: "Eventos en Prospect Park" },
    organization: "Prospect Park Alliance",
    orgType: "nonprofit",
    category: "outdoors",
    summary: {
      en: "Free walks, nature programmes and community events in Prospect Park, Brooklyn.",
      es: "Caminatas, programas de naturaleza y eventos comunitarios gratuitos en Prospect Park, Brooklyn.",
    },
    address: "Prospect Park, Brooklyn, NY 11215",
    neighbourhood: "Prospect Park",
    borough: "brooklyn",
    lat: 40.66013,
    lng: -73.96919,
    price: { kind: "free" },
    url: "https://www.prospectpark.org/",
    source: "Prospect Park Alliance",
    verified: CHECKED,
  },

  // Volunteering
  {
    slug: "new-york-cares",
    city: "new-york",
    name: { en: "New York Cares", es: "New York Cares" },
    organization: "New York Cares",
    orgType: "nonprofit",
    category: "volunteering",
    summary: {
      en: "Volunteer projects across the city, from food preparation and tutoring to parks and senior support.",
      es: "Proyectos de voluntariado por toda la ciudad, desde preparar comida y dar clases hasta parques y apoyo a personas mayores.",
    },
    where: { en: "Projects citywide", es: "Proyectos de toda la ciudad" },
    citywide: true,
    price: { kind: "free" },
    url: "https://www.newyorkcares.org/volunteers",
    source: "New York Cares",
    note: {
      en: "Create an account and complete a short online orientation before your first project.",
      es: "Crea una cuenta y completa una breve orientación en línea antes de tu primer proyecto.",
    },
    verified: CHECKED,
  },
  {
    slug: "nyc-service",
    city: "new-york",
    name: { en: "NYC Service", es: "NYC Service" },
    organization: "NYC Service",
    orgType: "government",
    category: "volunteering",
    summary: {
      en: "The city's volunteer portal, with opportunities by cause and borough.",
      es: "El portal de voluntariado de la ciudad, con oportunidades por causa y distrito.",
    },
    where: { en: "Citywide", es: "Toda la ciudad" },
    citywide: true,
    price: { kind: "free" },
    url: "https://www.nycservice.org/volunteer",
    source: "NYC Service",
    verified: CHECKED,
  },
];

/** The city, when the slug is one we cover. */
export function findActivityCity(slug: string): ActivityCity | undefined {
  return ACTIVITY_CITIES.find((city) => city.slug === slug);
}

/** Activities in one city, in the order they are written above. */
export function activitiesInCity(citySlug: string): Activity[] {
  return ACTIVITIES.filter((activity) => activity.city === citySlug);
}

export function activityCount(citySlug: string): number {
  return activitiesInCity(citySlug).length;
}

/** The neighbourhoods that actually have entries, sorted for a picker. */
export function activityAreas(citySlug: string): string[] {
  return [
    ...new Set(
      activitiesInCity(citySlug)
        .map((activity) => activity.neighbourhood)
        .filter((area): area is string => Boolean(area)),
    ),
  ].sort((a, b) => a.localeCompare(b));
}

/** Which cost filter an activity belongs to. Unknown prices only appear under "all". */
export function activityPriceBand(price: ActivityPrice): ActivityPriceBand {
  if (price.kind === "free") return "free";
  if (price.kind === "varies") return "varies";
  if (price.amount < 25) return "under-25";
  if (price.amount <= 75) return "25-to-75";
  return "over-75";
}
