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
    help: "Ayuda ahora",
    helpTitle: "Ayuda ahora: números de emergencia y líneas de ayuda",
  },
  selectors: {
    addictionLabel: "Tema",
    allTopics: "Todos los temas",
    languageLabel: "Idioma",
    apply: "Aplicar",
  },
  display: {
    label: "Pantalla",
    theme: "Tema",
    system: "Igual que mi dispositivo",
    light: "Claro",
    dark: "Oscuro",
    colorBlind: "Apto para daltonismo",
    colorBlindHint:
      "Para el daltonismo rojo-verde: el verde y el rojo pasan a azul y naranja.",
    textSize: "Tamaño del texto",
    sizeDefault: "Predeterminado",
    sizeLarge: "Grande",
    sizeLarger: "Más grande",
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
      cardText:
        "Líneas de ayuda, lecturas de recuperación, herramientas y guías.",
      title: "Recursos",
      summary:
        "Líneas de ayuda, lecturas de recuperación, herramientas y guías de gobiernos, organizaciones sin fines de lucro y las propias comunidades de recuperación.",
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
      youth: "Jóvenes",
      beginners: "Principiantes",
      children_welcome: "Apto para familias",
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
      secular: "Secular",
      secular_friendly: "Amigable con lo secular",
      lgbtq_friendly: "Amigable con LGBTQIA+",
      lgbtq_likely: "Probablemente amigable con LGBTQIA+",
      seniors: "Personas mayores",
      bipoc: "BIPOC (personas negras, indígenas y de color)",
      professionals: "Profesionales",
      dual_diagnosis: "Diagnóstico dual",
      fragrance_free: "Sin fragancias",
      deaf: "Sordos / con dificultad auditiva",
      blind: "Ciegos / baja visión",
      outdoor: "Al aire libre",
    },
    formatHints: {
      open: "Abierta (amigos y familiares bienvenidos)",
      closed: "Cerrada (para personas en recuperación)",
      secular: "Secular (indicada como secular)",
      secular_friendly: "Amigable con lo secular (indicada o estimada)",
      lgbtq_friendly: "Amigable con LGBTQIA+ (lo indica el listado)",
      lgbtq_likely:
        "Probablemente amigable con LGBTQIA+ (por el nombre o las notas)",
      children_welcome: "Apta para familias (se admiten niños)",
    },
    formatTitles: {
      secular_friendly:
        "Indicada como secular o estimada a partir del listado.",
      lgbtq_friendly:
        "El listado dice que esta reunión es amigable con LGBTQIA+.",
      lgbtq_likely:
        "Sugerido por el nombre o las notas de la reunión. El grupo no lo ha dicho expresamente.",
    },
    groupWho: "Para quién es",
    groupWelcome: "Ambiente y enfoque",
    groupFormat: "Formato de la reunión",
    groupAccess: "Accesibilidad",
    filters: "Filtros",
    forLabel: "Estoy buscando",
    forRecovery: "Reuniones para personas en recuperación",
    forFamily: "Reuniones para amigos y familiares",
    audienceFamily: "Amigos y familiares",
    allAddictions: "Todas las adicciones",
    showDetails: "Detalles y cómo unirse",
    howToJoin: "Cómo unirse",
    howToJoinOnline:
      "Elige Unirse en línea. Si te pide un ID de reunión o una contraseña, los encontrarás en las notas de abajo.",
    howToJoinInPerson:
      "Solo ve a la dirección de abajo. No necesitas inscribirte ni avisar que vas.",
    howToJoinFamily:
      "Cualquier persona preocupada por el consumo de otra es bienvenida, reciba o no ayuda esa persona.",
    languageFilter: "Idioma",
    languageAny: "Cualquier idioma (los míos primero)",
    languageMine: "Solo mis idiomas",
    languageNote:
      '"Solo mis idiomas" también incluye reuniones que no indican su idioma.',
    yourLanguagesAre: (names) => `Tus idiomas: ${names}.`,
    languageTitle: "Idioma que se habla en esta reunión",
    yourLanguage: "En un idioma que usas",
    directions: "Cómo llegar",
    directionsGoogle: "Google Maps",
    directionsApple: "Apple Maps",
    directionsOsm: "OpenStreetMap",
    approximateNote:
      "La posición en el mapa es aproximada. Confirma la dirección con el grupo.",
    viaReachout: (source) => `Listado de ${source}, recopilado por Reachout`,
    noResultsFamily:
      "Todavía no hay reuniones para amigos y familiares aquí. Prueba con una distancia mayor o con reuniones en línea.",
    resultsNear: (place) => `Reuniones cerca de ${place}`,
    resultsNearYou: "Reuniones cerca de ti",
    resultsOnline: "Reuniones en línea",
    resultsCount: (count) =>
      count === 1 ? "1 reunión encontrada" : `${count} reuniones encontradas`,
    perPage: "Mostrar",
    showingRange: (from, to, total) =>
      `Mostrando ${from.toLocaleString("es")}–${to.toLocaleString("es")} de ${total.toLocaleString("es")} reuniones`,
    previousPage: "Anterior",
    nextPage: "Siguiente",
    pageLabel: (page) => `Página ${page}`,
    paginationLabel: "Páginas de resultados",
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
  help: {
    title: "Ayuda ahora",
    lead: "Si alguien está en peligro inmediato, llame primero al número de emergencias. Todo lo que ve aquí es gratuito y nada de lo que haga en esta página se registra.",
    emergencyHeading: "Emergencias",
    emergencyUnknown:
      "Todavía no tenemos el número de emergencias de este país. En muchos teléfonos móviles, el 112 conecta con los servicios de emergencia locales. Elija su país abajo para ver las líneas de ayuda locales.",
    callNumber: (number) => `Llamar al ${number}`,
    countryLabel: "Su país",
    countryOther: "Otro país",
    countryApply: "Mostrar",
    countryNote:
      "Se usa solo para mostrar los números correctos. Su elección se guarda en una cookie en su dispositivo, no en nuestros servidores.",
    countryGuessed:
      "Lo hemos deducido del idioma de su navegador. Nunca usamos su ubicación.",
    showingFor: (country) => `Mostrando números de ${country}.`,
    crisisHeading: "Crisis y apoyo emocional",
    addictionHeading: "Alcohol, drogas y otras adicciones",
    noLocal:
      "Todavía no tenemos líneas de ayuda locales para este país. Estos directorios reúnen líneas de ayuda de todo el mundo.",
    elsewhereHeading: "Otros países",
    elsewhereText:
      "Si su país no aparece, estos directorios reúnen líneas de ayuda verificadas de todo el mundo.",
    overdoseHeading: "¿Cree que alguien tiene una sobredosis?",
    overdoseSigns: "Señales",
    overdoseSteps: "Qué hacer",
    overdoseSource: (source) =>
      `Basado en la orientación de ${source} y SAMHSA.`,
    overdoseMore: "Leer la orientación completa",
    quickExit: "Salida rápida",
    quickExitHelp:
      'Sale de este sitio al instante y reemplaza esta página en su historial, así que "Atrás" no vuelve aquí. También puede pulsar Esc tres veces.',
    moreHeading: "Más ayuda",
    moreText:
      "Encuentre reuniones, lecturas de recuperación, lecturas diarias, herramientas de autoayuda y guías.",
    browseResources: "Ver todos los recursos",
    disclaimer:
      "Solo incluimos servicios de gobiernos, organizaciones sin fines de lucro y las propias comunidades de recuperación, nunca líneas de derivación de pago. Los números cambian; si alguno no funciona, use el sitio web de la organización. Esta página no es consejo médico.",
    checked: (date) => `Verificado ${date}`,
    visit: "Visitar sitio",
  },
  activities: {
    title: "Actividades sobrias",
    lead: "Lugares reales y planes gratuitos: clubes sociales sobrios, centros de recuperación entre pares, clases, cultura y voluntariado. Cada entrada enlaza al organizador para que puedas comprobar los detalles antes de ir.",
    searchLabel: "Buscar ciudades",
    searchPlaceholder: "Buscar una ciudad",
    searchCityPlaceholder: (city) => `Buscar en ${city}`,
    search: "Buscar",
    cities: "Ciudades",
    cityCount: (count) =>
      `${count} ${count === 1 ? "actividad" : "actividades"}`,
    viewCity: (city) => `Explorar ${city}`,
    worldMapLabel: "Mapa de ciudades con actividades sobrias",
    mapLabelFor: (city) => `Mapa de actividades sobrias en ${city}`,
    onTheMap: "Lugares en el mapa",
    acrossCity: "Por toda la ciudad",
    checked: (date) => `Comprobado el ${date}`,
    free: "Gratis",
    suggested: "Paga lo que puedas",
    varies: "Precio variable",
    aboutPrice: (amount) => `≈ ${amount}`,
    fromPrice: (amount) => `Desde ${amount}`,
    perMonth: "/mes",
    filters: "Filtros",
    all: "Todo",
    allCosts: "Todos los precios",
    allBoroughs: "Todos los distritos",
    allAreas: "Todos los barrios",
    category: "Categoría",
    cost: "Precio",
    borough: "Distrito",
    area: "Barrio",
    clearAll: "Borrar todo",
    categories: {
      active: "Activo",
      social: "Social",
      culture: "Cultura",
      outdoors: "Aire libre",
      volunteering: "Voluntariado",
    },
    costs: {
      free: "Gratis",
      "under-25": "Menos de 25 $",
      "25-to-75": "25–75 $",
      "over-75": "Más de 75 $",
    },
    boroughs: {
      manhattan: "Manhattan",
      brooklyn: "Brooklyn",
      queens: "Queens",
      bronx: "El Bronx",
      "staten-island": "Staten Island",
    },
    orgTypes: {
      nonprofit: "Sin fines de lucro",
      government: "Gobierno",
      community: "Grupo comunitario",
      commercial: "Comercial",
    },
    audiences: {
      "18-plus": "18+",
      "young-adults": "Adultos jóvenes",
      wheelchair: "Accesible en silla de ruedas",
      spanish: "Se habla español",
    },
    noResults: "Nada coincide con esos filtros",
    noResultsText: "Prueba a quitar un filtro o buscar otra cosa.",
    backToWorld: "Todas las ciudades",
    backToCity: (city) => `Volver a ${city}`,
    useLocation: "Usar mi ubicación",
    locating: "Buscando tu ciudad…",
    locatingNearby: "Buscando lugares cerca de ti…",
    locationFailed:
      "No pudimos obtener tu ubicación. Aun así puedes explorar las ciudades de abajo.",
    locationFailedNearby:
      "No pudimos obtener tu ubicación. La lista sigue en el orden habitual.",
    nearYou: (city, distance) =>
      `${city} es la ciudad cubierta más cercana, a unos ${distance}.`,
    noCityNear: "Todavía no hay ninguna ciudad cubierta cerca de ti.",
    sortedByDistance: "Mostrando primero los lugares más cercanos.",
    guideOrder: "De vuelta al orden habitual.",
    clearNearby: "Mostrar orden habitual",
    away: (distance: string) => `a ${distance}`,
    km: "km",
    mapKeyMissing:
      "El mapa no está disponible ahora mismo. Usa la lista de abajo.",
    skipToResults: "Saltar a la lista",
    verifiedNote:
      "Comprobamos cada entrada en la página del propio organizador. Los detalles cambian, así que confirma antes de ir.",
    pricesNote:
      "Los precios son aproximados y se comprobaron en la fecha indicada.",
    externalNote: "Los enlaces abren el sitio web del organizador.",
    addNote:
      "Pronto podrás añadir tus propias actividades. Por ahora, cada entrada se revisa a mano.",
    visitSite: "Visitar el sitio web",
    seeDetails: "Ver detalles",
    suggestCity:
      "Nueva York es la primera ciudad. Iremos añadiendo más a medida que las comprobemos.",
  },
  library: {
    helpBannerTitle: "¿Necesita ayuda ahora mismo?",
    helpBannerText: "Números de emergencia y líneas de ayuda de su país.",
    helpBannerLink: "Ayuda ahora",
    readingsHeading: "Lectura de hoy",
    readingsText: "Un breve pasaje para hoy y enlaces a más lecturas diarias.",
    readNow: "Leer la lectura de hoy",
    filtersHeading: "Filtrar",
    countryLabel: "País",
    anyCountry: "En todas partes",
    languageLabel: "Idioma",
    anyLanguage: "Cualquier idioma",
    audienceLabel: "Para",
    audienceAny: "Cualquiera",
    audienceRecovery: "Personas en recuperación",
    audienceFamily: "Familiares y amistades",
    showingFor: (topic) => `Mostrando recursos sobre ${topic}.`,
    showingAll: "Mostrando recursos de todos los temas.",
    apply: "Aplicar",
    empty:
      "Todavía no hay nada que coincida con estos filtros. Pruebe otro tema, idioma o país.",
    sectionHelplines: "Líneas de ayuda",
    sectionHelplinesText:
      "Líneas gratuitas a las que puede llamar, escribir o chatear.",
    sectionTreatment: "Cómo encontrar tratamiento",
    sectionTreatmentText: "Directorios y servicios de tratamiento profesional.",
    sectionProgram: "Grupos de apoyo y reuniones en línea",
    sectionProgramText:
      "Comunidades de recuperación. Encuentre reuniones cerca de usted en el buscador de reuniones.",
    sectionLiterature: "Lecturas de recuperación",
    sectionLiteratureText:
      "Libros y folletos, gratuitos en los sitios de las propias editoriales cuando lo ofrecen.",
    sectionDaily: "Lecturas diarias",
    sectionDailyText:
      "Una breve lectura para hoy. Una se muestra aquí completa; las demás están en los sitios web de sus editoriales.",
    categoriesHeading: "¿Qué está buscando?",
    allResources: "Todos los recursos",
    jumpTo: "Otros tipos de recursos",
    count: (n) => (n === 1 ? "1 recurso" : `${n} recursos`),
    nothingYet: "Todavía no hay nada para este tema",
    passageFrom: (section) => `Dharma de Recuperación · ${section}`,
    readBook: "Leer el libro",
    moreReadings: "Más lecturas diarias",
    moreReadingsText:
      "Están en los sitios web de las propias comunidades. Enlazamos a ellas y nunca las copiamos.",
    sectionTool: "Herramientas de autoayuda",
    sectionToolText:
      "Aplicaciones y hojas de trabajo de gobiernos, universidades y organizaciones sin fines de lucro.",
    sectionGuide: "Guías e información",
    sectionGuideText:
      "Información clara sobre sustancias, tratamiento y recuperación.",
    sectionHarm: "Prevención de sobredosis y reducción de daños",
    sectionHarmText:
      "Información práctica de seguridad, pensada para mantener a las personas con vida.",
    origin: {
      fellowship: "Comunidad de recuperación",
      government: "Gobierno",
      nonprofit: "Sin fines de lucro",
      university: "Universidad",
      independent: "Independiente",
    },
    originTitle: {
      fellowship:
        "Publicado o gestionado por la propia comunidad de recuperación",
      government: "Gestionado por un organismo del gobierno",
      nonprofit: "Gestionado por una organización sin fines de lucro",
      university: "De una universidad",
      independent: "No publicado por una comunidad de recuperación",
    },
    access: {
      free: "Gratis",
      paid: "De pago",
      audio: "Audio",
      sign: "Lengua de signos",
      app: "Aplicación",
    },
    worldwide: "En todo el mundo",
    healthTitle: "Información de salud",
    healthText:
      "Resúmenes en lenguaje sencillo de la Biblioteca Nacional de Medicina de EE. UU. sobre adicciones, tratamiento y cómo cuidarse en la recuperación.",
    healthCredit:
      "Cortesía de MedlinePlus de la Biblioteca Nacional de Medicina de EE. UU.",
    healthReadOriginal: "Leer esto en MedlinePlus",
    healthUpdated: (date) => `Última actualización desde MedlinePlus: ${date}`,
    healthAlsoCalled: "También se llama:",
    healthNotAdvice:
      "Información general, no es consejo médico. Si piensa dejar el alcohol o algunas drogas, hable primero con un médico, porque dejarlos de golpe puede ser peligroso.",
    healthEmpty: "Todavía no hay información de salud para este tema.",
    healthBack: "Toda la información de salud",
    copingTitle: "Habilidades de afrontamiento y terapia",
    copingText:
      "Guías prácticas para antojos, detonantes y situaciones sociales, y descripciones sencillas de terapias comunes.",
    copingGuides: "Habilidades de afrontamiento",
    copingTherapies: "Tipos de terapia",
    copingTherapiesText:
      "Descripciones breves con nuestras palabras. Cada una enlaza a una fuente confiable. Un médico o consejero puede ayudarte a elegir.",
    copingReadMore: (source) => `Leer más en ${source}`,
    copingBack: "Todas las habilidades",
    copingNotAdvice:
      "Información general, no consejo médico. No sustituye a un médico, un consejero ni a tu red de apoyo.",
    copingCrisis: "¿Estás en peligro o piensas hacerte daño?",
    copingCrisisLink: "Usa «Ayuda ahora».",
    copingDraft: "Borrador, aún sin revisar. Solo visible en pruebas.",
    credit:
      "Estos recursos provienen de las organizaciones enlazadas. No cobramos por incluir a nadie y que aparezcan aquí no significa que los recomendemos.",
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
    sourcesHeading: "De dónde viene la información de las reuniones",
    sourcesIntro:
      "Los listados de reuniones provienen de listas públicas publicadas por las agrupaciones y sus oficinas regionales de servicio. Cada reunión enlaza a su lista original.",
    sources: [
      "Las reuniones de Narcóticos Anónimos se leen directamente de los servidores BMLT que operan las regiones de NA en todo el mundo.",
      "Las reuniones de Alcohólicos Anónimos y de otras agrupaciones, y las de Al-Anon, Nar-Anon y Gam-Anon para amigos y familiares, las recopila Reachout (reachout.kurtrasmussen.com) a partir de las listas originales.",
      "Los datos cambian, así que confirma con el grupo antes de ir.",
    ],
    independence:
      "Sober Way of Life no está afiliado a ninguna agrupación u organización de servicio, ni cuenta con su respaldo.",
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
