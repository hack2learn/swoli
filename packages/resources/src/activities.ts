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
  | { kind: "suggested" }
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
    slug: "met-museum",
    city: "new-york",
    name: {
      en: "The Metropolitan Museum of Art",
      es: "El Museo Metropolitano de Arte",
    },
    organization: "The Metropolitan Museum of Art",
    orgType: "nonprofit",
    category: "culture",
    summary: {
      en: "One of the world's great art museums: Egyptian temples, European paintings, the Costume Institute and the Cloisters.",
      es: "Uno de los grandes museos de arte del mundo: templos egipcios, pintura europea, el Costume Institute y los Cloisters.",
    },
    address: "1000 Fifth Ave, New York, NY 10028",
    neighbourhood: "Upper East Side",
    borough: "manhattan",
    lat: 40.77838,
    lng: -73.96316,
    price: { kind: "suggested" },
    url: "https://www.metmuseum.org/plan-your-visit",
    source: "The Metropolitan Museum of Art",
    note: {
      en: "New York State residents and NY, NJ and CT students pay what they wish ($0.01 minimum); otherwise $30 for adults. Closed Wednesdays.",
      es: "Los residentes del estado de Nueva York y estudiantes de NY, NJ y CT pagan lo que quieran (mínimo 0,01 $); si no, 30 $ para adultos. Cerrado los miércoles.",
    },
    verified: CHECKED,
  },
  {
    slug: "amnh",
    city: "new-york",
    name: {
      en: "American Museum of Natural History",
      es: "Museo Americano de Historia Natural",
    },
    organization: "American Museum of Natural History",
    orgType: "nonprofit",
    category: "culture",
    summary: {
      en: "Dinosaurs, the blue whale, the Rose Center and the Gilder Center, with more than 40 permanent halls.",
      es: "Dinosaurios, la ballena azul, el Rose Center y el Gilder Center, con más de 40 salas permanentes.",
    },
    address: "200 Central Park West, New York, NY 10024",
    neighbourhood: "Upper West Side",
    borough: "manhattan",
    lat: 40.78136,
    lng: -73.97278,
    price: { kind: "suggested" },
    url: "https://www.amnh.org/plan-your-visit/admission",
    source: "American Museum of Natural History",
    note: {
      en: "New York State residents pay what they wish for general admission (suggested $25); otherwise $37. Ticketed exhibitions cost extra.",
      es: "Los residentes del estado de Nueva York pagan lo que quieran por la entrada general (25 $ sugeridos); si no, 37 $. Las exposiciones con entrada aparte cuestan más.",
    },
    verified: CHECKED,
  },
  {
    slug: "moma",
    city: "new-york",
    name: {
      en: "Museum of Modern Art (MoMA)",
      es: "Museo de Arte Moderno (MoMA)",
    },
    organization: "The Museum of Modern Art",
    orgType: "nonprofit",
    category: "culture",
    summary: {
      en: "Modern and contemporary art, from Van Gogh's Starry Night to new commissions, plus film and design.",
      es: "Arte moderno y contemporáneo, desde La noche estrellada de Van Gogh hasta encargos recientes, además de cine y diseño.",
    },
    address: "11 W 53rd St, New York, NY 10019",
    neighbourhood: "Midtown",
    borough: "manhattan",
    lat: 40.76108,
    lng: -73.97715,
    price: { kind: "suggested" },
    url: "https://www.moma.org/visit/",
    source: "The Museum of Modern Art",
    note: {
      en: "Free for New York State residents on Fridays 5:30–8:30 pm, with an advance ticket; otherwise $30. Visitors 16 and under are free.",
      es: "Gratis para residentes del estado de Nueva York los viernes de 17:30 a 20:30, con entrada anticipada; si no, 30 $. Menores de 17 años entran gratis.",
    },
    verified: CHECKED,
  },
  {
    slug: "whitney-museum",
    city: "new-york",
    name: {
      en: "Whitney Museum of American Art",
      es: "Museo Whitney de Arte Americano",
    },
    organization: "Whitney Museum of American Art",
    orgType: "nonprofit",
    category: "culture",
    summary: {
      en: "American art with a strong collection of twentieth-century and contemporary work, plus views over the Hudson.",
      es: "Arte estadounidense con una sólida colección del siglo XX y contemporánea, además de vistas sobre el Hudson.",
    },
    address: "99 Gansevoort St, New York, NY 10014",
    neighbourhood: "Meatpacking District",
    borough: "manhattan",
    lat: 40.73946,
    lng: -74.00938,
    price: { kind: "suggested" },
    url: "https://whitney.org/visit/free-days-and-nights",
    source: "Whitney Museum of American Art",
    note: {
      en: "Free for everyone Fridays 5–10 pm and the second Sunday of the month, with a ticket. Visitors 25 and under are free any day.",
      es: "Gratis para todos los viernes de 17:00 a 22:00 y el segundo domingo del mes, con entrada. Los menores de 26 años entran gratis cualquier día.",
    },
    verified: CHECKED,
  },
  {
    slug: "guggenheim",
    city: "new-york",
    name: {
      en: "Solomon R. Guggenheim Museum",
      es: "Museo Solomon R. Guggenheim",
    },
    organization: "Solomon R. Guggenheim Foundation",
    orgType: "nonprofit",
    category: "culture",
    summary: {
      en: "Frank Lloyd Wright's spiral building and its modern art collection on Museum Mile.",
      es: "El edificio en espiral de Frank Lloyd Wright y su colección de arte moderno en Museum Mile.",
    },
    address: "1071 Fifth Ave, New York, NY 10128",
    neighbourhood: "Upper East Side",
    borough: "manhattan",
    lat: 40.78301,
    lng: -73.95912,
    price: { kind: "suggested" },
    url: "https://www.guggenheim.org/plan-your-visit",
    source: "Solomon R. Guggenheim Foundation",
    note: {
      en: "Pay what you wish on Tuesdays and Sundays 4–5:30 pm (suggested $10, $1 minimum); otherwise $30. Book ahead.",
      es: "Paga lo que quieras los martes y domingos de 16:00 a 17:30 (10 $ sugeridos, mínimo 1 $); si no, 30 $. Reserva con antelación.",
    },
    verified: CHECKED,
  },
  {
    slug: "museum-of-the-city-of-new-york",
    city: "new-york",
    name: {
      en: "Museum of the City of New York",
      es: "Museo de la Ciudad de Nueva York",
    },
    organization: "Museum of the City of New York",
    orgType: "nonprofit",
    category: "culture",
    summary: {
      en: "The city's own museum: its history, people, activism and changing neighbourhoods.",
      es: "El museo de la propia ciudad: su historia, su gente, el activismo y los barrios cambiantes.",
    },
    address: "1220 Fifth Ave, New York, NY 10029",
    neighbourhood: "East Harlem",
    borough: "manhattan",
    lat: 40.79254,
    lng: -73.952,
    price: { kind: "suggested" },
    url: "https://www.mcny.org/visit",
    source: "Museum of the City of New York",
    note: {
      en: "New York City residents pay what they can; free for everyone on Wednesdays. Otherwise $23, and visitors 18 and under are free.",
      es: "Los residentes de la ciudad de Nueva York pagan lo que puedan; gratis para todos los miércoles. Si no, 23 $, y los menores de 19 años entran gratis.",
    },
    verified: CHECKED,
  },
  {
    slug: "brooklyn-museum",
    city: "new-york",
    name: { en: "Brooklyn Museum", es: "Museo de Brooklyn" },
    organization: "Brooklyn Museum",
    orgType: "nonprofit",
    category: "culture",
    summary: {
      en: "Encyclopedic art in Prospect Heights, from ancient Egypt to contemporary work and The Dinner Party.",
      es: "Arte enciclopédico en Prospect Heights, del antiguo Egipto al arte contemporáneo y The Dinner Party.",
    },
    address: "200 Eastern Parkway, Brooklyn, NY 11238",
    neighbourhood: "Prospect Heights",
    borough: "brooklyn",
    lat: 40.67135,
    lng: -73.96368,
    price: { kind: "suggested" },
    url: "https://www.brooklynmuseum.org/visit/tickets",
    source: "Brooklyn Museum",
    note: {
      en: "Pay what you can at the admissions desk; online and kiosk tickets charge the suggested $20. Visitors 19 and under are free.",
      es: "Paga lo que puedas en la taquilla; en línea y en las máquinas se cobra el importe sugerido de 20 $. Los menores de 20 años entran gratis.",
    },
    verified: CHECKED,
  },
  {
    slug: "queens-museum",
    city: "new-york",
    name: { en: "Queens Museum", es: "Museo de Queens" },
    organization: "Queens Museum",
    orgType: "nonprofit",
    category: "culture",
    summary: {
      en: "Contemporary art in a World's Fair building, home of the Panorama of the City of New York.",
      es: "Arte contemporáneo en un edificio de la Feria Mundial, hogar del Panorama de la Ciudad de Nueva York.",
    },
    address:
      "New York City Building, Flushing Meadows Corona Park, Queens, NY 11368",
    neighbourhood: "Flushing Meadows Corona Park",
    borough: "queens",
    lat: 40.74591,
    lng: -73.84672,
    price: { kind: "suggested" },
    url: "https://queensmuseum.org/visit",
    source: "Queens Museum",
    note: {
      en: "Pay what you wish, suggested $8. Free for children 12 and under and IDNYC holders. Closed Monday and Tuesday.",
      es: "Paga lo que quieras, 8 $ sugeridos. Gratis para menores de 13 años y titulares de IDNYC. Cerrado lunes y martes.",
    },
    verified: CHECKED,
  },
  {
    slug: "moma-ps1",
    city: "new-york",
    name: { en: "MoMA PS1", es: "MoMA PS1" },
    organization: "The Museum of Modern Art",
    orgType: "nonprofit",
    category: "culture",
    summary: {
      en: "MoMA's contemporary-art outpost in a former school in Long Island City, with large-scale installations.",
      es: "La sede de arte contemporáneo del MoMA en una antigua escuela de Long Island City, con instalaciones de gran formato.",
    },
    address: "22-25 Jackson Ave, Long Island City, NY 11101",
    neighbourhood: "Long Island City",
    borough: "queens",
    lat: 40.74556,
    lng: -73.9471,
    price: { kind: "free" },
    url: "https://momaps1.org/en/visit",
    source: "MoMA PS1",
    note: {
      en: "Free for everyone. Closed Tuesdays and Wednesdays.",
      es: "Gratis para todos. Cerrado martes y miércoles.",
    },
    verified: CHECKED,
  },
  {
    slug: "bronx-museum",
    city: "new-york",
    name: { en: "The Bronx Museum", es: "El Museo del Bronx" },
    organization: "The Bronx Museum of the Arts",
    orgType: "nonprofit",
    category: "culture",
    summary: {
      en: "Contemporary art by Bronx and international artists, always free, on the Grand Concourse.",
      es: "Arte contemporáneo de artistas del Bronx e internacionales, siempre gratis, en el Grand Concourse.",
    },
    address: "1040 Grand Concourse, Bronx, NY 10456",
    neighbourhood: "Grand Concourse",
    borough: "bronx",
    lat: 40.83109,
    lng: -73.91998,
    price: { kind: "free" },
    url: "https://bronxmuseum.org/visit/",
    source: "The Bronx Museum of the Arts",
    note: {
      en: "Always free. During renovation only the North Wing is open, Wednesday to Sunday.",
      es: "Siempre gratis. Durante la reforma solo abre el ala norte, de miércoles a domingo.",
    },
    verified: CHECKED,
  },
  {
    slug: "staten-island-museum",
    city: "new-york",
    name: { en: "Staten Island Museum", es: "Museo de Staten Island" },
    organization: "Staten Island Museum",
    orgType: "nonprofit",
    category: "culture",
    summary: {
      en: "Art, natural science and local history on the grounds of Snug Harbor.",
      es: "Arte, ciencias naturales e historia local en los terrenos de Snug Harbor.",
    },
    address: "1000 Richmond Terrace, Building A, Staten Island, NY 10301",
    neighbourhood: "Snug Harbor",
    borough: "staten-island",
    lat: 40.64498,
    lng: -74.1019,
    price: { kind: "suggested" },
    url: "https://www.statenislandmuseum.org/visit",
    source: "Staten Island Museum",
    note: {
      en: "Suggested admission $8, pay what you can. Open Wednesday to Sunday.",
      es: "Entrada sugerida de 8 $, paga lo que puedas. Abierto de miércoles a domingo.",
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
  // Bowling
  {
    slug: "melody-lanes",
    city: "new-york",
    name: { en: "Melody Lanes", es: "Melody Lanes" },
    organization: "Melody Lanes",
    orgType: "commercial",
    category: "social",
    summary: {
      en: "Classic 26-lane bowling alley with arcade, glow bowling, and full-service bar in Sunset Park.",
      es: "Bolera clásica de 26 carriles con arcade, boliche luminoso y bar en Sunset Park.",
    },
    address: "461 37th St, Brooklyn, NY 11232",
    borough: "brooklyn",
    lat: 40.6433,
    lng: -74.0117,
    price: {
      kind: "amount",
      amount: 65,
      prefix: "about",
      unit: "visit",
    },
    url: "https://melodylanesny.com/",
    source: "Melody Lanes",
    note: {
      en: "Commercial venue with bar service. Per-lane pricing; call (718) 832-2695 for reservations.",
      es: "Lugar comercial con servicio de bar. Precios por carril; llama al (718) 832-2695 para reservaciones.",
    },
    verified: CHECKED,
  },
  {
    slug: "bowl-360-astoria",
    city: "new-york",
    name: { en: "Bowl 360 Astoria", es: "Bowl 360 Astoria" },
    organization: "Bowl 360 Astoria",
    orgType: "commercial",
    category: "social",
    summary: {
      en: "Bowling alley with arcade games and bar in Astoria, Queens.",
      es: "Bolera con juegos arcade y bar en Astoria, Queens.",
    },
    address: "19-45 49th St, Astoria, NY 11103",
    borough: "queens",
    lat: 40.7574,
    lng: -73.9323,
    price: {
      kind: "amount",
      amount: 32,
      prefix: "about",
      unit: "visit",
    },
    url: "https://bowl360astoria.nyc/",
    source: "Bowl 360 Astoria",
    note: {
      en: "Commercial venue with bar service.",
      es: "Lugar comercial con servicio de bar.",
    },
    verified: CHECKED,
  },
  {
    slug: "funfest-mill-basin",
    city: "new-york",
    name: { en: "Funfest Mill Basin Bowl", es: "Funfest Mill Basin Bowl" },
    organization: "Funfest Mill Basin Bowl",
    orgType: "commercial",
    category: "social",
    summary: {
      en: "Brooklyn's largest bowling center with 34 refurbished lanes, arcade, and sports bar.",
      es: "El centro de boliche más grande de Brooklyn con 34 carriles renovados, arcade y bar deportivo.",
    },
    address: "6161 Strickland Ave, Brooklyn, NY 11234",
    borough: "brooklyn",
    lat: 40.5964,
    lng: -73.8564,
    price: {
      kind: "amount",
      amount: 18,
      prefix: "about",
      unit: "visit",
    },
    url: "https://funfestmillbasin.com/",
    source: "Funfest Mill Basin Bowl",
    note: {
      en: "Commercial venue with sports bar and food service. Family-friendly with auto-bumpers and kosher options.",
      es: "Lugar comercial con bar deportivo y servicio de alimentos. Apto para familias con bumpers automáticos y opciones kosher.",
    },
    verified: CHECKED,
  },
  // Movie theaters
  {
    slug: "film-forum",
    city: "new-york",
    name: { en: "Film Forum", es: "Film Forum" },
    organization: "Film Forum",
    orgType: "nonprofit",
    category: "culture",
    summary: {
      en: "Independent nonprofit cinema in West Village showing repertory classics and new releases since 1970.",
      es: "Cine sin fines de lucro en West Village mostrando clásicos de repertorio y estrenos desde 1970.",
    },
    address: "209 W Houston St, New York, NY 10014",
    borough: "manhattan",
    lat: 40.7291,
    lng: -74.0032,
    price: {
      kind: "amount",
      amount: 18,
      prefix: "about",
      unit: "visit",
    },
    url: "https://filmforum.org/",
    source: "Film Forum",
    verified: CHECKED,
  },
  {
    slug: "bam-rose-cinemas",
    city: "new-york",
    name: { en: "BAM Rose Cinemas", es: "BAM Rose Cinemas" },
    organization: "Brooklyn Academy of Music",
    orgType: "nonprofit",
    category: "culture",
    summary: {
      en: "Cinema at the Brooklyn Academy of Music featuring film, dance, theater, and music events.",
      es: "Cine en la Academia de Música de Brooklyn con películas, danza, teatro y eventos de música.",
    },
    address: "30 Lafayette Ave, Brooklyn, NY 11217",
    borough: "brooklyn",
    lat: 40.6867,
    lng: -73.9765,
    price: { kind: "varies" },
    url: "https://www.bam.org/film",
    source: "Brooklyn Academy of Music",
    note: {
      en: "Part of BAM, a major cultural institution. Admission varies by event.",
      es: "Parte de BAM, una importante institución cultural. La admisión varía según el evento.",
    },
    verified: CHECKED,
  },
  {
    slug: "museum-of-the-moving-image",
    city: "new-york",
    name: {
      en: "Museum of the Moving Image",
      es: "Museo de la Imagen en Movimiento",
    },
    organization: "Museum of the Moving Image",
    orgType: "nonprofit",
    category: "culture",
    summary: {
      en: "Museum in Astoria showcasing film, television, and digital media with interactive exhibitions and screenings.",
      es: "Museo en Astoria que muestra cine, televisión y medios digitales con exposiciones interactivas y proyecciones.",
    },
    address: "36-01 35th Ave, Astoria, NY 11106",
    borough: "queens",
    lat: 40.7599,
    lng: -73.9224,
    price: {
      kind: "amount",
      amount: 15,
      prefix: "about",
      unit: "visit",
    },
    url: "https://movingimage.org/",
    source: "Museum of the Moving Image",
    note: {
      en: "50% discount for pay-what-you-wish Fridays (2–8 PM). Free for children under 6.",
      es: "Descuento del 50% para entrada de pago voluntario los viernes (2–8 PM). Gratis para menores de 6 años.",
    },
    verified: CHECKED,
  },
  // Escape rooms & hands-on
  {
    slug: "brainxcape-escape-room",
    city: "new-york",
    name: {
      en: "BrainXcape Escape Room NYC",
      es: "BrainXcape Escape Room NYC",
    },
    organization: "BrainXcape",
    orgType: "commercial",
    category: "social",
    summary: {
      en: "Top-rated escape room in Financial District with 5 cinematic-themed rooms and no alcohol service.",
      es: "Sala de escape con calificación máxima en el Distrito Financiero con 5 salas temáticas cinemáticas.",
    },
    address: "160 Broadway, 3rd Floor, New York, NY 10038",
    borough: "manhattan",
    lat: 40.7074,
    lng: -74.0113,
    price: {
      kind: "amount",
      amount: 50,
      prefix: "about",
      unit: "visit",
    },
    url: "https://brainxcape.com/",
    source: "BrainXcape",
    note: {
      en: "Private games for 2–10 players, 60 minutes. Wheelchair accessible. No alcohol served.",
      es: "Juegos privados para 2–10 jugadores, 60 minutos. Accesible en silla de ruedas. No se sirve alcohol.",
    },
    verified: CHECKED,
  },
  {
    slug: "beat-the-bomb-brooklyn",
    city: "new-york",
    name: { en: "Beat The Bomb Brooklyn", es: "Beat The Bomb Brooklyn" },
    organization: "Beat The Bomb",
    orgType: "commercial",
    category: "social",
    summary: {
      en: "Interactive game experience in DUMBO with 5 game rooms, team challenges, and bomb finale; 60–90 minutes.",
      es: "Experiencia de juego interactivo en DUMBO con 5 salas de juegos, desafíos de equipo y final de bomba; 60–90 minutos.",
    },
    address: "255 Water St, Brooklyn, NY 11201",
    borough: "brooklyn",
    lat: 40.7037,
    lng: -73.9897,
    price: {
      kind: "amount",
      amount: 35,
      prefix: "about",
      unit: "visit",
    },
    url: "https://beatthebomb.com/brooklyn",
    source: "Beat The Bomb Brooklyn",
    note: {
      en: "Commercial venue with bar and food service. Teams of 2–6. Ages 6+ for slime bomb; 8+ for paint/foam.",
      es: "Lugar comercial con bar y servicio de alimentos. Equipos de 2–6. Edades 6+ para bomba de lodo; 8+ para pintura/espuma.",
    },
    verified: CHECKED,
  },
  // Spas & mind-body
  {
    slug: "othership-flatiron",
    city: "new-york",
    name: { en: "Othership Flatiron", es: "Othership Flatiron" },
    organization: "Othership",
    orgType: "commercial",
    category: "social",
    summary: {
      en: "Guided sauna, ice bath, and breathwork experience in Flatiron; drop-in classes available.",
      es: "Experiencia guiada de sauna, baño de hielo y respiración en Flatiron; clases abiertas disponibles.",
    },
    address: "23 W 20th St, New York, NY 10011",
    borough: "manhattan",
    lat: 40.7399,
    lng: -73.9956,
    price: {
      kind: "amount",
      amount: 45,
      prefix: "about",
      unit: "visit",
    },
    url: "https://www.othership.us/locations/flatiron",
    source: "Othership",
    note: {
      en: "Commercial wellness venue with no alcohol service. First session often discounted.",
      es: "Lugar de bienestar comercial sin servicio de alcohol. La primera sesión generalmente tiene descuento.",
    },
    verified: CHECKED,
  },
  // Neighborhood markets & arcades
  {
    slug: "grand-bazaar-nyc",
    city: "new-york",
    name: { en: "Grand Bazaar NYC", es: "Grand Bazaar NYC" },
    organization: "Grand Bazaar NYC",
    orgType: "nonprofit",
    category: "culture",
    summary: {
      en: "NYC's largest weekly curated market on the Upper West Side every Sunday with 100+ vendors: antiques, vintage, art, food.",
      es: "El mercado semanal más grande de NYC los domingos en Upper West Side con 100+ vendedores: antigüedades, vintage, arte, comida.",
    },
    address: "100 W 77th St, New York, NY 10024",
    borough: "manhattan",
    lat: 40.7819,
    lng: -73.9793,
    price: { kind: "free" },
    url: "https://grandbazaarnyc.org/",
    source: "Grand Bazaar NYC",
    note: {
      en: "Nonprofit market. Open every Sunday, indoors and outdoors, 10 AM–5 PM. Profits support 4 NYC public schools.",
      es: "Mercado sin fines de lucro. Abierto todos los domingos, adentro y afuera, 10 AM–5 PM. Las ganancias apoyan 4 escuelas públicas de NYC.",
    },
    verified: CHECKED,
  },
  {
    slug: "rab-s-country-lanes",
    city: "new-york",
    name: { en: "Rab's Country Lanes", es: "Rab's Country Lanes" },
    organization: "Rab's Country Lanes",
    orgType: "commercial",
    category: "social",
    summary: {
      en: "Staten Island's longest-running bowling alley with 48 lanes, arcade games, and full bar service.",
      es: "Bolera de más larga trayectoria de Staten Island con 48 carriles, juegos arcade y servicio de bar completo.",
    },
    address: "1600 Hylan Blvd, Staten Island, NY 10305",
    borough: "staten-island",
    lat: 40.5811,
    lng: -74.1292,
    price: {
      kind: "amount",
      amount: 20,
      prefix: "about",
      unit: "visit",
    },
    url: "https://rabscountrylanes.com/",
    source: "Rab's Country Lanes",
    note: {
      en: "Commercial venue with bar service. Largest bowling facility in the city.",
      es: "Lugar comercial con servicio de bar. La instalación de boliche más grande de la ciudad.",
    },
    verified: CHECKED,
  },
  {
    slug: "the-great-escape-room-queens",
    city: "new-york",
    name: {
      en: "The Great Escape Room Queens",
      es: "The Great Escape Room Queens",
    },
    organization: "The Great Escape Room",
    orgType: "commercial",
    category: "social",
    summary: {
      en: "Escape room games in Rego Park, Queens with multiple themed rooms for 2–8 players, 60 minutes.",
      es: "Juegos de escape en Rego Park, Queens con varias salas temáticas para 2–8 jugadores, 60 minutos.",
    },
    address: "62-33 Woodhaven Blvd, Rego Park, NY 11374",
    borough: "queens",
    lat: 40.7142,
    lng: -73.8359,
    price: {
      kind: "amount",
      amount: 32,
      prefix: "about",
      unit: "visit",
    },
    url: "https://thegreatescaperoom.com/queens/",
    source: "The Great Escape Room",
    note: {
      en: "Commercial escape-room venue. No alcohol served.",
      es: "Lugar comercial de sala de escape. No se sirve alcohol.",
    },
    verified: CHECKED,
  },
  {
    slug: "chinatown-fair-arcade",
    city: "new-york",
    name: {
      en: "Chinatown Fair Family Fun Center",
      es: "Chinatown Fair Family Fun Center",
    },
    organization: "Chinatown Fair",
    orgType: "commercial",
    category: "social",
    summary: {
      en: "Classic arcade in Manhattan's Chinatown with vintage and modern games, tokens or card system.",
      es: "Arcade clásica en Chinatown de Manhattan con juegos vintage y modernos, sistema de fichas o tarjeta.",
    },
    address: "8 Mott St, New York, NY 10013",
    borough: "manhattan",
    lat: 40.7154,
    lng: -73.9971,
    price: {
      kind: "amount",
      amount: 25,
      prefix: "about",
      unit: "visit",
    },
    url: "https://chinatownfair.biz/",
    source: "Chinatown Fair",
    note: {
      en: "Commercial arcade. Family-friendly games venue with no alcohol service.",
      es: "Arcade comercial. Lugar de juegos apto para familias sin servicio de alcohol.",
    },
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
  if (price.kind === "suggested" || price.kind === "varies") return "varies";
  if (price.amount < 25) return "under-25";
  if (price.amount <= 75) return "25-to-75";
  return "over-75";
}
