import type { Messages } from "./types.ts";

// Spanish (neutral, informal "tú"). Draft translation: please have a native speaker review it.
export const es: Messages = {
  siteName: "Sober Way of Life",
  description:
    "Reuniones, recursos y comunidad para una vida sobria, estés donde estés.",
  nav: {
    main: "Principal",
    meetings: "Reuniones",
    resources: "Recursos",
    activities: "Actividades",
    events: "Eventos",
    stories: "Historias",
    about: "Acerca de",
  },
  selectors: {
    addictionLabel: "Tema",
    allTopics: "Todos los temas",
    languageLabel: "Idioma",
    apply: "Aplicar",
  },
  addictions: {
    alcohol: "Alcohol",
    narcotics: "Drogas y narcóticos",
    cannabis: "Cannabis",
    gambling: "Juego compulsivo",
    nicotine: "Nicotina y tabaco",
    food: "Comida y alimentación",
    "sex-and-love": "Sexo y amor",
    codependency: "Codependencia",
    "internet-gaming": "Internet y videojuegos",
  },
  home: {
    tagline:
      "Reuniones, recursos y comunidad para una vida sobria, estés donde estés.",
    heroAlt:
      "Amanecer sobre colinas verdes con un camino que serpentea hacia la luz",
    showingAll: {
      strong: "Mostrando todos los temas.",
      rest: "Elige uno en el menú de arriba para ver contenido para tu situación. Tu elección se queda en tu navegador.",
    },
    showingFor: {
      strong: (topic) => `Mostrando contenido sobre ${topic}.`,
      rest: "Puedes cambiarlo cuando quieras con el menú de arriba.",
    },
  },
  sections: {
    meetings: {
      card: "Encontrar una reunión",
      cardText:
        "Reuniones presenciales y en línea, en cualquier lugar del mundo.",
      title: "Buscador de reuniones",
      summary:
        "Encuentra reuniones presenciales y en línea en cualquier lugar del mundo, con filtros por día, hora y tema.",
    },
    resources: {
      card: "Recursos",
      cardText: "Artículos, herramientas y líneas de ayuda confiables.",
      title: "Recursos",
      summary:
        "Artículos, herramientas y líneas de ayuda confiables, actualizados automáticamente.",
    },
    activities: {
      card: "Actividades sobrias",
      cardText: "Planes que no giran en torno a beber o consumir.",
      title: "Actividades sobrias",
      summary:
        "Actividades compartidas por la comunidad, desde caminatas hasta noches de juegos de mesa.",
    },
    events: {
      card: "Eventos",
      cardText: "Encuentros, talleres y celebraciones cerca de ti o en línea.",
      title: "Eventos",
      summary: "Encuentros y talleres publicados por la comunidad.",
    },
    stories: {
      card: "Historias",
      cardText: "Experiencias reales de personas que van por el mismo camino.",
      title: "Historias",
      summary:
        "Experiencias compartidas por personas en recuperación, de forma anónima si lo prefieren.",
    },
  },
  finder: {
    placeLabel: "Ciudad o dirección",
    placePlaceholder: "Berlín, 10001, Ciudad de México…",
    search: "Buscar",
    useLocation: "Usar mi ubicación",
    locating: "Buscando tu ubicación…",
    locationFailed:
      "No pudimos obtener tu ubicación. Escribe una ciudad o dirección.",
    distanceLabel: "A menos de",
    daysLabel: "Días",
    timeLabel: "Hora del día",
    anyTime: "Cualquier hora",
    morning: "Mañana",
    afternoon: "Tarde",
    evening: "Noche",
    overnight: "Madrugada",
    venueLabel: "Dónde",
    venueAny: "Presencial y en línea",
    venueInPerson: "Presencial",
    venueOnline: "En línea",
    venueHybrid: "Híbrida",
    formatsLabel: "Tipo de reunión",
    formats: {
      open: "Abierta",
      closed: "Cerrada",
      women: "Mujeres",
      men: "Hombres",
      lgbtq: "LGBTQIA+",
      young_people: "Jóvenes",
      beginners: "Principiantes",
      children_welcome: "Se admiten niños",
      speaker: "Orador",
      discussion: "Discusión",
      step_study: "Estudio de pasos",
      topic: "Tema",
      literature: "Estudio de literatura",
      traditions: "Tradiciones",
      meditation: "Meditación",
      candlelight: "A la luz de las velas",
      wheelchair: "Acceso para sillas de ruedas",
      non_smoking: "Sin humo",
    },
    formatHints: {
      open: "Abierta (amigos y familiares bienvenidos)",
      closed: "Cerrada (para personas en recuperación)",
    },
    groupWho: "Para quién es",
    groupFormat: "Formato de la reunión",
    groupAccess: "Accesibilidad",
    filters: "Filtros",
    resultsNear: (place) => `Reuniones cerca de ${place}`,
    resultsNearYou: "Reuniones cerca de ti",
    resultsOnline: "Reuniones en línea",
    resultsCount: (count) =>
      count === 1 ? "1 reunión encontrada" : `${count} reuniones encontradas`,
    resultsTruncated: (count) =>
      `Mostrando las ${count} más cercanas. Acota la búsqueda para ver otras.`,
    noResults:
      "No se encontraron reuniones. Prueba con una distancia mayor o menos filtros.",
    noResultsTopic: (topic) =>
      `Todavía no tenemos reuniones de ${topic}. Iremos añadiendo más agrupaciones.`,
    showAllTopics: "Mostrar todos los temas",
    placeNotFound:
      "No pudimos encontrar ese lugar. Prueba con una ciudad cercana.",
    searchUnavailable:
      "La búsqueda de reuniones no está disponible en este momento.",
    startPrompt:
      "Escribe una ciudad o dirección, o usa tu ubicación, para encontrar reuniones cerca de ti.",
    browseOnline: "Ver reuniones en línea",
    mapLabel: "Mapa de las ubicaciones de las reuniones",
    searchHere: "Buscar en esta zona",
    away: (distance) => `a ${distance}`,
    inPerson: "Presencial",
    online: "En línea",
    hybrid: "Presencial y en línea",
    viewDetails: "Detalles",
    backToResults: "Volver a los resultados",
    joinOnline: "Unirse en línea",
    dialIn: "Llamar para unirse",
    timeZoneNote: (zone) =>
      `Las horas se muestran en la zona horaria de la reunión (${zone}).`,
    confirmNote:
      "Los datos de una reunión pueden cambiar. Confirma con el grupo antes de ir.",
    listedFrom: (source) => `Listado de ${source}`,
    updated: (date) => `actualizado el ${date}`,
    minutes: (count) => `${count} min`,
    notes: "Notas",
    location: "Ubicación",
    when: "Cuándo",
    meetingType: "Tipo de reunión",
    notFound: "No pudimos encontrar esa reunión. Puede que se haya eliminado.",
    mapAttribution: "Datos del mapa",
  },
  comingSoon: {
    badge: "Próximamente",
    willSee: (topic) => `Aquí verás contenido sobre ${topic}.`,
    chooseTopic: "Elige un tema arriba para enfocar esta página.",
  },
  about: {
    title: "Acerca de",
    heading: "Acerca de Sober Way of Life",
    intro:
      "Sober Way of Life es un lugar gratuito y global para encontrar reuniones, recursos y comunidad para quienes construyen una vida sobria, y para las personas que los apoyan.",
    privacyHeading: "Principios de privacidad",
    privacyItems: [
      "Sin publicidad y sin rastreadores ni analíticas de terceros.",
      "El tema que eliges (por ejemplo, alcohol o juego) se guarda solo en una cookie en tu navegador. No se registra ni se comparte.",
      "Puedes navegar sin necesidad de una cuenta.",
      "Las cuentas, cuando lleguen, solo requerirán un nombre de usuario. No se pedirá tu nombre real ni un correo electrónico.",
    ],
    outro: "Este sitio está en construcción. Pronto habrá más.",
  },
  notFound: {
    title: "Página no encontrada",
    back: "Volver a la página de inicio",
  },
  footer: {
    text: "Sin rastreadores ni anuncios. Tus elecciones de tema e idioma se guardan solo en cookies en tu navegador.",
    aboutLink: "Acerca de y privacidad",
  },
};
