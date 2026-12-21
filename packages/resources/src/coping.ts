import type { AddictionSlug } from "@swoli/db";
import type { LocalizedText } from "./types.ts";

/**
 * Coping guides written for this site, and short descriptions of common therapies. They are general
 * information, not medical advice. A guide is shown to the public only once `reviewed` is true (a person has
 * read it and approved it); until then it appears on staging only.
 */
export interface CopingGuide {
  /** Used in the address: /resources/coping/<slug>. */
  slug: string;
  topics: AddictionSlug[] | "all";
  order: number;
  reviewed: boolean;
  title: LocalizedText;
  summary: LocalizedText;
  intro: LocalizedText;
  steps: LocalizedText[];
  closing: LocalizedText;
}

export interface Therapy {
  slug: string;
  name: LocalizedText;
  /** In our own words. */
  summary: LocalizedText;
  /** The trusted page to read more on. We link to it; we never copy its text. */
  url: string;
  source: string;
  topics: AddictionSlug[] | "all";
  order: number;
  verified: string;
}

const SUBSTANCES: AddictionSlug[] = [
  "alcohol",
  "narcotics",
  "cannabis",
  "nicotine",
];

export const COPING_GUIDES: readonly CopingGuide[] = [
  {
    slug: "riding-out-a-craving",
    topics: "all",
    order: 10,
    reviewed: true,
    title: { en: "Riding out a craving", es: "Cómo sobrellevar un antojo" },
    summary: {
      en: "A craving is strong, but it rises and passes. Here is a way to get through it without acting on it.",
      es: "Un antojo es fuerte, pero sube y pasa. Esta es una forma de superarlo sin actuar.",
    },
    intro: {
      en: "Cravings feel urgent, but most fade within minutes to an hour, even if you do nothing. Some people call this urge surfing: you notice the wave, stay with it and let it pass.",
      es: "Los antojos parecen urgentes, pero la mayoría se desvanece en minutos o en una hora, aunque no hagas nada. Algunas personas lo llaman surfear el impulso: notas la ola, te quedas con ella y la dejas pasar.",
    },
    steps: [
      {
        en: "Name it. Say to yourself, “This is a craving. It is not an order.”",
        es: "Ponle nombre. Dite: «Esto es un antojo. No es una orden».",
      },
      {
        en: "Delay. Promise yourself ten minutes before you decide anything. Then ten more.",
        es: "Aplaza. Prométete diez minutos antes de decidir nada. Luego, diez más.",
      },
      {
        en: "Notice where you feel it (chest, stomach, hands) and how it changes. Breathe slowly, longer out than in.",
        es: "Observa dónde lo sientes (pecho, estómago, manos) y cómo cambia. Respira despacio, más largo al soltar el aire que al tomarlo.",
      },
      {
        en: "Change the scene. Walk, drink water, wash your face, step outside.",
        es: "Cambia de escena. Camina, bebe agua, lávate la cara, sal a la calle.",
      },
      {
        en: "Reach out. Call or message someone who knows, or go to a meeting.",
        es: "Pide apoyo. Llama o escribe a alguien que lo sepa, o ve a una reunión.",
      },
      {
        en: "Write down what set it off and how long it lasted. That helps next time.",
        es: "Anota qué lo provocó y cuánto duró. Te ayudará la próxima vez.",
      },
    ],
    closing: {
      en: "If a craving does not pass, or you are in danger, use Help now.",
      es: "Si el antojo no pasa, o estás en peligro, usa «Ayuda ahora».",
    },
  },
  {
    slug: "the-halt-check",
    topics: "all",
    order: 20,
    reviewed: true,
    title: { en: "The HALT check", es: "El chequeo HALT" },
    summary: {
      en: "Hungry, angry, lonely, tired: four common states that make urges harder. Check them first.",
      es: "Hambre, enojo, soledad y cansancio: cuatro estados comunes que hacen más difíciles los impulsos. Revísalos primero.",
    },
    intro: {
      en: "HALT is a quick question to ask when you feel shaky: am I Hungry, Angry, Lonely or Tired? Each makes cravings and bad decisions more likely, and each has a simple first step.",
      es: "HALT es una pregunta rápida cuando te sientes inestable: ¿tengo Hambre, estoy Enojado, me siento Solo o estoy Cansado? Cada uno aumenta los antojos y las malas decisiones, y cada uno tiene un primer paso sencillo.",
    },
    steps: [
      {
        en: "Hungry: eat something real, and drink water.",
        es: "Hambre: come algo de verdad y bebe agua.",
      },
      {
        en: "Angry: step away, move your body, then say what is wrong to someone safe or on paper.",
        es: "Enojo: aléjate, mueve el cuerpo y luego cuenta lo que pasa a alguien de confianza o por escrito.",
      },
      {
        en: "Lonely: contact a person, even briefly. A call, a text or a meeting counts.",
        es: "Soledad: busca a una persona, aunque sea un momento. Una llamada, un mensaje o una reunión cuentan.",
      },
      {
        en: "Tired: rest, or at least stop making big decisions until you have slept.",
        es: "Cansancio: descansa, o al menos no tomes decisiones importantes hasta haber dormido.",
      },
    ],
    closing: {
      en: "Often meeting one of these needs is enough to make the urge smaller.",
      es: "A menudo, atender una de estas necesidades basta para que el impulso sea menor.",
    },
  },
  {
    slug: "handling-triggers",
    topics: "all",
    order: 30,
    reviewed: true,
    title: {
      en: "Handling triggers and risky situations",
      es: "Cómo manejar los detonantes y las situaciones de riesgo",
    },
    summary: {
      en: "Know what sets you off, plan for it, and have a way out ready.",
      es: "Conoce lo que te detona, planifica y ten lista una salida.",
    },
    intro: {
      en: "A trigger is a person, place, feeling or moment that stirs an urge. You cannot avoid all of them, but you can know them and plan.",
      es: "Un detonante es una persona, un lugar, un sentimiento o un momento que despierta un impulso. No puedes evitarlos todos, pero puedes conocerlos y planificar.",
    },
    steps: [
      {
        en: "List your triggers: places, people, times of day, emotions, money, stress.",
        es: "Haz una lista de tus detonantes: lugares, personas, horas del día, emociones, dinero, estrés.",
      },
      {
        en: "Mark the ones you can avoid for now, and the ones you cannot.",
        es: "Marca los que puedes evitar por ahora y los que no.",
      },
      {
        en: "For each one you cannot avoid, write a plan: who you will tell, what you will do instead, and how you will leave.",
        es: "Para cada uno que no puedas evitar, escribe un plan: a quién se lo dirás, qué harás en su lugar y cómo te irás.",
      },
      {
        en: "Keep your plan where you can reach it, such as your phone notes.",
        es: "Guarda el plan donde lo tengas a mano, por ejemplo en las notas del teléfono.",
      },
      {
        en: "After a hard moment, look at what worked and change the plan.",
        es: "Después de un momento difícil, mira qué funcionó y ajusta el plan.",
      },
    ],
    closing: {
      en: "A slip does not erase your progress. Learn from it, tell someone, and keep going.",
      es: "Una recaída no borra tu progreso. Aprende de ella, cuéntaselo a alguien y sigue adelante.",
    },
  },
  {
    slug: "saying-no",
    topics: "all",
    order: 40,
    reviewed: true,
    title: {
      en: "Saying no to a drink, a drug or a bet",
      es: "Cómo decir que no a un trago, una droga o una apuesta",
    },
    summary: {
      en: "Short, calm ways to turn something down, and how to leave when you need to.",
      es: "Formas breves y tranquilas de rechazar algo, y cómo irte cuando lo necesites.",
    },
    intro: {
      en: "You do not owe anyone a long explanation. A short, steady answer is usually enough.",
      es: "No le debes a nadie una explicación larga. Una respuesta breve y firme suele bastar.",
    },
    steps: [
      {
        en: "Keep it short: “No thanks, I’m good.” Say it once, calmly.",
        es: "Que sea breve: «No, gracias, estoy bien». Dilo una vez, con calma.",
      },
      {
        en: "Hold something else: a soda, tea or water gives your hands a job and stops repeated offers.",
        es: "Ten algo en la mano: un refresco, un té o agua ocupa las manos y evita que te lo ofrezcan de nuevo.",
      },
      {
        en: "If someone pushes, repeat yourself or change the subject. You can say, “I’d rather not talk about it.”",
        es: "Si insisten, repite lo mismo o cambia de tema. Puedes decir: «Prefiero no hablar de eso».",
      },
      {
        en: "Have an exit: your own transport, a time you will leave, and a friend who knows.",
        es: "Ten una salida: tu propio transporte, una hora para irte y un amigo que lo sepa.",
      },
      {
        en: "Leave when you need to. You do not have to wait for a good moment.",
        es: "Vete cuando lo necesites. No hace falta esperar un buen momento.",
      },
    ],
    closing: {
      en: "Choosing the people and places around you is part of recovery too.",
      es: "Elegir con quién y dónde estás también es parte de la recuperación.",
    },
  },
  {
    slug: "holidays-and-social-events",
    topics: "all",
    order: 50,
    reviewed: true,
    title: {
      en: "Getting through holidays and social events",
      es: "Cómo pasar las fiestas y los eventos sociales",
    },
    summary: {
      en: "Weddings, holidays and work parties can be hard. Plan ahead so you stay in charge.",
      es: "Las bodas, las fiestas y los eventos de trabajo pueden ser difíciles. Planifica para mantener el control.",
    },
    intro: {
      en: "Events that used to involve using can feel risky, and family occasions bring their own stress. A little planning goes a long way.",
      es: "Los eventos que antes incluían consumir pueden sentirse arriesgados, y las reuniones familiares traen su propio estrés. Un poco de planificación ayuda mucho.",
    },
    steps: [
      {
        en: "Decide first whether to go, how long to stay and when you will leave.",
        es: "Decide antes si vas, cuánto tiempo te quedas y cuándo te irás.",
      },
      {
        en: "Bring a supportive person, or tell one you trust where you are going.",
        es: "Lleva a una persona que te apoye, o dile a alguien de confianza adónde vas.",
      },
      {
        en: "Arrange your own transport and your own drink.",
        es: "Organiza tu propio transporte y tu propia bebida.",
      },
      {
        en: "Find a quiet spot for a break, such as a walk or a call.",
        es: "Busca un lugar tranquilo para un descanso, como un paseo o una llamada.",
      },
      {
        en: "Plan something afterwards: a meeting, a message to a friend or an early night.",
        es: "Planifica algo para después: una reunión, un mensaje a un amigo o acostarte temprano.",
      },
    ],
    closing: {
      en: "It is fine to say no to an invitation. Your recovery comes first.",
      es: "Está bien rechazar una invitación. Tu recuperación es lo primero.",
    },
  },
  {
    slug: "building-a-routine",
    topics: "all",
    order: 60,
    reviewed: true,
    title: {
      en: "Building a daily routine",
      es: "Cómo crear una rutina diaria",
    },
    summary: {
      en: "A steady day gives you less empty time and fewer risky moments.",
      es: "Un día con estructura deja menos tiempo vacío y menos momentos de riesgo.",
    },
    intro: {
      en: "Early recovery can leave big gaps in the day. A simple routine fills them with things that help.",
      es: "El inicio de la recuperación puede dejar grandes huecos en el día. Una rutina sencilla los llena con cosas que ayudan.",
    },
    steps: [
      {
        en: "Keep regular times for waking, meals and sleep.",
        es: "Mantén horarios regulares para despertar, comer y dormir.",
      },
      {
        en: "Add something that supports recovery each day: a meeting, a call, a reading or a walk.",
        es: "Añade algo cada día que apoye tu recuperación: una reunión, una llamada, una lectura o un paseo.",
      },
      {
        en: "Plan the hours that used to be risky, such as evenings or paydays.",
        es: "Planifica las horas que antes eran de riesgo, como las noches o los días de pago.",
      },
      {
        en: "Include something you enjoy, and some movement and daylight.",
        es: "Incluye algo que disfrutes, y algo de movimiento y luz natural.",
      },
      {
        en: "Start small. Two or three habits you keep are better than ten you drop.",
        es: "Empieza poco a poco. Dos o tres hábitos que mantengas valen más que diez que abandones.",
      },
    ],
    closing: {
      en: "If you miss a day, start again the next one.",
      es: "Si fallas un día, vuelve a empezar al siguiente.",
    },
  },
  {
    slug: "rebuilding-relationships",
    topics: "all",
    order: 70,
    reviewed: true,
    title: {
      en: "Rebuilding relationships and trust",
      es: "Cómo reconstruir relaciones y la confianza",
    },
    summary: {
      en: "Trust returns slowly, through steady actions rather than promises.",
      es: "La confianza regresa poco a poco, con acciones constantes más que con promesas.",
    },
    intro: {
      en: "Addiction often strains the people closest to us. Repair takes time, and the other person may not be ready. That is their right.",
      es: "La adicción suele desgastar a quienes están más cerca. Reparar lleva tiempo, y la otra persona puede no estar lista. Está en su derecho.",
    },
    steps: [
      {
        en: "Show up reliably in small ways: do what you say, on time.",
        es: "Sé confiable en lo pequeño: haz lo que dices, a tiempo.",
      },
      {
        en: "Listen without defending yourself. Let them say how it affected them.",
        es: "Escucha sin ponerte a la defensiva. Deja que digan cómo les afectó.",
      },
      {
        en: "Say sorry plainly, and change what you can. Avoid asking for forgiveness in return.",
        es: "Pide perdón con sencillez y cambia lo que puedas. No exijas el perdón a cambio.",
      },
      {
        en: "Respect limits they set, such as time apart or no contact.",
        es: "Respeta los límites que pongan, como tiempo separados o sin contacto.",
      },
      {
        en: "Build new connections too: meetings, groups, hobbies and volunteering.",
        es: "Crea también nuevas conexiones: reuniones, grupos, aficiones y voluntariado.",
      },
    ],
    closing: {
      en: "A counsellor or a family group can help both sides. Find support in Resources.",
      es: "Un consejero o un grupo familiar puede ayudar a ambas partes. Busca apoyo en Recursos.",
    },
  },
  {
    slug: "supporting-someone",
    topics: "all",
    order: 80,
    reviewed: true,
    title: {
      en: "Supporting a friend or family member",
      es: "Cómo apoyar a un amigo o familiar",
    },
    summary: {
      en: "How to help someone you care about without losing yourself.",
      es: "Cómo ayudar a alguien que te importa sin perderte a ti mismo.",
    },
    intro: {
      en: "Loving someone with an addiction is hard. You cannot make them change, but how you respond matters, and you need support too.",
      es: "Querer a alguien con una adicción es difícil. No puedes obligarlo a cambiar, pero tu forma de responder importa, y tú también necesitas apoyo.",
    },
    steps: [
      {
        en: "Choose a calm moment. Say what you have noticed and that you care, without blame.",
        es: "Elige un momento tranquilo. Di lo que has notado y que te importa, sin culpar.",
      },
      {
        en: "Listen more than you lecture. Ask what would help.",
        es: "Escucha más de lo que sermoneas. Pregunta qué ayudaría.",
      },
      {
        en: "Set clear limits you can keep, such as not giving money or not covering for them.",
        es: "Pon límites claros que puedas cumplir, como no dar dinero ni encubrirlos.",
      },
      {
        en: "Learn about the condition and the options for treatment.",
        es: "Infórmate sobre la condición y las opciones de tratamiento.",
      },
      {
        en: "Look after yourself: sleep, friends, and a group for families such as Al-Anon or Nar-Anon.",
        es: "Cuídate: dormir, amistades y un grupo para familiares como Al-Anon o Nar-Anon.",
      },
    ],
    closing: {
      en: "If anyone is in danger, use Help now.",
      es: "Si alguien está en peligro, usa «Ayuda ahora».",
    },
  },
  {
    slug: "grounding-5-4-3-2-1",
    topics: "all",
    order: 90,
    reviewed: true,
    title: {
      en: "Grounding with 5-4-3-2-1",
      es: "Conexión al presente con 5-4-3-2-1",
    },
    summary: {
      en: "A quick exercise that uses your senses to calm a racing mind or a rush of anxiety.",
      es: "Un ejercicio rápido que usa los sentidos para calmar una mente acelerada o un golpe de ansiedad.",
    },
    intro: {
      en: "When stress or anxiety spikes, your mind can race ahead. Grounding brings your attention back to what is here right now, which often takes the edge off an urge.",
      es: "Cuando el estrés o la ansiedad se disparan, la mente se adelanta. Conectar con el presente devuelve la atención a lo que hay aquí y ahora, y a menudo suaviza el impulso.",
    },
    steps: [
      {
        en: "Pause and take one slow breath, longer out than in.",
        es: "Haz una pausa y respira despacio, más largo al soltar el aire que al tomarlo.",
      },
      {
        en: "Look around and name 5 things you can see.",
        es: "Mira a tu alrededor y nombra 5 cosas que puedas ver.",
      },
      {
        en: "Notice 4 things you can feel, such as your feet on the floor or the chair under you.",
        es: "Nota 4 cosas que puedas sentir, como los pies en el suelo o la silla bajo ti.",
      },
      {
        en: "Listen for 3 things you can hear.",
        es: "Escucha 3 cosas que puedas oír.",
      },
      {
        en: "Find 2 things you can smell, or 2 smells you like.",
        es: "Busca 2 cosas que puedas oler, o 2 olores que te gusten.",
      },
      {
        en: "Name 1 thing you can taste, or take a sip of water.",
        es: "Nombra 1 cosa que puedas saborear, o toma un sorbo de agua.",
      },
    ],
    closing: {
      en: "If this does not help or you feel unsafe, use Help now.",
      es: "Si esto no ayuda o te sientes en peligro, usa «Ayuda ahora».",
    },
  },
  {
    slug: "sleep-and-wind-down",
    topics: "all",
    order: 100,
    reviewed: true,
    title: {
      en: "Sleep and winding down",
      es: "Dormir y relajarse por la noche",
    },
    summary: {
      en: "Poor sleep makes cravings and low moods harder. A simple evening routine can help.",
      es: "Dormir mal hace más difíciles los antojos y los bajones de ánimo. Una rutina sencilla por la noche puede ayudar.",
    },
    intro: {
      en: "Early on, sleep is often disrupted, and being tired makes urges stronger. You cannot force sleep, but you can make it more likely.",
      es: "Al principio el sueño suele alterarse, y el cansancio vuelve más fuertes los impulsos. No puedes forzar el sueño, pero sí hacerlo más probable.",
    },
    steps: [
      {
        en: "Keep a regular bedtime and wake-up time, even on weekends.",
        es: "Mantén una hora fija para acostarte y levantarte, también los fines de semana.",
      },
      {
        en: "Cut back on caffeine after midday, and avoid nicotine close to bedtime.",
        es: "Reduce la cafeína después del mediodía y evita la nicotina cerca de la hora de dormir.",
      },
      {
        en: "Dim the lights and put screens away for the last half hour.",
        es: "Baja las luces y deja las pantallas la última media hora.",
      },
      {
        en: "Do something calm: a warm shower, stretching, reading or slow breathing.",
        es: "Haz algo tranquilo: una ducha tibia, estiramientos, leer o respirar despacio.",
      },
      {
        en: "If you cannot sleep after about 20 minutes, get up, do something quiet in low light, and try again when drowsy.",
        es: "Si no puedes dormir tras unos 20 minutos, levántate, haz algo tranquilo con poca luz y vuelve a intentarlo cuando tengas sueño.",
      },
    ],
    closing: {
      en: "If sleep problems last for weeks, talk to a doctor. For urgent help, use Help now.",
      es: "Si los problemas de sueño duran semanas, habla con un médico. Para ayuda urgente, usa «Ayuda ahora».",
    },
  },
  {
    slug: "paws-post-acute-withdrawal",
    topics: SUBSTANCES,
    order: 110,
    reviewed: true,
    title: {
      en: "Post-acute withdrawal symptoms (PAWS)",
      es: "Síntomas de abstinencia posagudos (PAWS)",
    },
    summary: {
      en: "Some people feel low, anxious or foggy for weeks or months after the first withdrawal. This is common and it improves.",
      es: "Algunas personas se sienten bajas, ansiosas o confusas durante semanas o meses tras la abstinencia inicial. Es común y mejora.",
    },
    intro: {
      en: "After the acute phase of withdrawal ends, the brain is still recalibrating. Mood swings, poor sleep, low energy and trouble concentrating can come and go in waves. They are not a sign you are failing.",
      es: "Cuando termina la fase aguda de la abstinencia, el cerebro sigue reajustándose. Los cambios de humor, el mal sueño, la poca energía y la dificultad para concentrarse pueden ir y venir en oleadas. No son señal de que estés fracasando.",
    },
    steps: [
      {
        en: "Expect waves. Keep a simple daily note of mood, sleep and energy, so you can see the trend over weeks.",
        es: "Espera las oleadas. Anota cada día el ánimo, el sueño y la energía, para ver la tendencia durante semanas.",
      },
      {
        en: "Keep a steady routine: meals, sleep and activity at similar times each day.",
        es: "Mantén una rutina estable: comidas, sueño y actividad a horas parecidas cada día.",
      },
      {
        en: "Exercise a little most days. A daily walk is enough to start.",
        es: "Haz un poco de ejercicio la mayoría de los días. Para empezar basta una caminata diaria.",
      },
      {
        en: "Lower your expectations for focus and memory for now. Write things down and break tasks into small steps.",
        es: "Baja por ahora tus expectativas de concentración y memoria. Escribe las cosas y divide las tareas en pasos pequeños.",
      },
      {
        en: "Tell a doctor or counsellor if low mood lasts, gets worse, or includes thoughts of harming yourself.",
        es: "Avisa a un médico o consejero si el bajo ánimo dura, empeora o incluye pensamientos de hacerte daño.",
      },
    ],
    closing: {
      en: "If you feel unsafe or think about harming yourself, use Help now.",
      es: "Si te sientes en peligro o piensas en hacerte daño, usa «Ayuda ahora».",
    },
  },
  {
    slug: "pause-skill",
    topics: "all",
    order: 120,
    reviewed: true,
    title: { en: "The PAUSE skill", es: "La habilidad PAUSA" },
    summary: {
      en: "PAUSE is a four-step way to stop, steady yourself and choose a response instead of reacting on autopilot.",
      es: "PAUSA es un método de cuatro pasos para parar, calmarte y elegir una respuesta en lugar de reaccionar en automático.",
    },
    intro: {
      en: "PAUSE is our own short wording for a common idea: a brief pause between a trigger and your action gives you room to choose. Use it when a strong feeling starts to push you.",
      es: "PAUSA es nuestra forma breve de expresar una idea común: una pausa corta entre el desencadenante y tu acción te da espacio para elegir. Úsala cuando un sentimiento fuerte empiece a empujarte.",
    },
    steps: [
      {
        en: "Pause. Stop moving for a moment. Do not decide anything yet.",
        es: "Pausa. Detente un momento. No decidas nada todavía.",
      },
      {
        en: "Relax your body. Unclench your jaw and shoulders, and let your hands soften.",
        es: "Relaja el cuerpo. Suelta la mandíbula y los hombros, y afloja las manos.",
      },
      {
        en: "Activate a breath. Take one slow breath, longer out than in.",
        es: "Activa la respiración. Toma una respiración lenta, más larga al soltar que al tomar.",
      },
      {
        en: "Use your senses. Name one thing you see, hear and feel right now.",
        es: "Usa tus sentidos. Nombra una cosa que ves, oyes y sientes ahora mismo.",
      },
      {
        en: "Select a response. Ask: what would help me in the long run? Then do that.",
        es: "Elige una respuesta. Pregúntate: ¿qué me ayudaría a largo plazo? Luego hazlo.",
      },
    ],
    closing: {
      en: "Practise when you are calm, so the steps come easily when you need them.",
      es: "Practícalo cuando estés tranquilo, para que los pasos salgan solos cuando los necesites.",
    },
  },
  {
    slug: "window-of-tolerance",
    topics: "all",
    order: 130,
    reviewed: true,
    title: { en: "Your window of tolerance", es: "Tu ventana de tolerancia" },
    summary: {
      en: "Your window of tolerance is the range where you can think and feel without being flooded or shut down. Learn to notice when you leave it.",
      es: "Tu ventana de tolerancia es el rango en el que puedes pensar y sentir sin verte desbordado ni apagado. Aprende a notar cuándo la dejas.",
    },
    intro: {
      en: "Above the window you may feel anxious, angry or overwhelmed. Below it you may feel numb, flat or exhausted. Both make urges harder to manage. The goal is not to stay calm all the time, but to return to the window sooner.",
      es: "Por encima de la ventana puedes sentirte ansioso, enojado o abrumado. Por debajo, adormecido, apagado o agotado. Ambos estados dificultan manejar los impulsos. La meta no es estar tranquilo siempre, sino volver a la ventana más pronto.",
    },
    steps: [
      {
        en: "Learn your signs. Notice what happens in your body when you are too high (racing heart, tight chest) or too low (heavy limbs, blank mind).",
        es: "Conoce tus señales. Observa qué pasa en tu cuerpo cuando estás demasiado arriba (corazón acelerado, pecho apretado) o demasiado abajo (miembros pesados, mente en blanco).",
      },
      {
        en: "Check in a few times a day. Ask: am I inside my window right now?",
        es: "Revísate varias veces al día. Pregúntate: ¿estoy dentro de mi ventana ahora mismo?",
      },
      {
        en: "If you are too high, slow down: lengthen your exhale, lower your voice, or put your feet on the floor.",
        es: "Si estás demasiado arriba, baja el ritmo: alarga la exhalación, baja la voz o apoya los pies en el suelo.",
      },
      {
        en: "If you are too low, activate gently: stand up, open a window, or do one small task.",
        es: "Si estás demasiado abajo, activa suavemente: ponte de pie, abre una ventana o haz una tarea pequeña.",
      },
      {
        en: "Plan for hard times. Decide now which two or three steps you will use when you leave the window.",
        es: "Planea los momentos difíciles. Decide ahora qué dos o tres pasos usarás cuando salgas de la ventana.",
      },
    ],
    closing: {
      en: "If you often feel far outside your window, or feel unsafe, tell a clinician or use Help now.",
      es: "Si a menudo te sientes muy fuera de tu ventana, o te sientes en peligro, habla con un profesional o usa «Ayuda ahora».",
    },
  },
  {
    slug: "copingskill-toolbox",
    topics: "all",
    order: 140,
    reviewed: true,
    title: {
      en: "Building your coping skill toolbox",
      es: "Armar tu caja de herramientas para sobrellevar",
    },
    summary: {
      en: "A written list of things that work for you, ready before a crisis. Build it when you are calm.",
      es: "Una lista escrita de cosas que te funcionan, lista antes de una crisis. Hazla cuando estés tranquilo.",
    },
    intro: {
      en: "When urges hit, memory goes blank. A toolbox written in advance gives you options to pick from, so you do not have to invent something under pressure.",
      es: "Cuando llegan los impulsos, la memoria se queda en blanco. Una caja de herramientas escrita antes te da opciones para elegir, sin tener que inventar algo bajo presión.",
    },
    steps: [
      {
        en: "List what has helped before, even a little: a walk, a call, music, a shower, a meeting.",
        es: "Anota lo que te ha ayudado antes, aunque sea poco: caminar, llamar, música, una ducha, una reunión.",
      },
      {
        en: "Sort the list into groups: body, mind, people, places. Aim for at least two items in each.",
        es: "Ordena la lista en grupos: cuerpo, mente, personas, lugares. Procura tener al menos dos cosas en cada grupo.",
      },
      {
        en: "Add the contacts you would call, with numbers saved in your phone.",
        es: "Añade los contactos a quienes llamarías, con sus números guardados en el teléfono.",
      },
      {
        en: "Remove the things that make urges worse, such as certain places, apps or people, and plan around them.",
        es: "Quita lo que empeora los impulsos, como ciertos lugares, aplicaciones o personas, y planea alrededor de ellos.",
      },
      {
        en: "Keep the list where you can reach it fast, and review it every few weeks.",
        es: "Guarda la lista donde puedas verla rápido, y revísala cada pocas semanas.",
      },
    ],
    closing: {
      en: "Your toolbox is a starting point. If you run out of tools during a crisis, use Help now.",
      es: "Tu caja de herramientas es un punto de partida. Si se te acaban las herramientas en una crisis, usa «Ayuda ahora».",
    },
  },
  {
    slug: "brain-overdrive",
    topics: "all",
    order: 150,
    reviewed: true,
    title: { en: "Brain overdrive", es: "Mente acelerada" },
    summary: {
      en: "A mind that races, loops or will not switch off makes urges louder. Here are ways to slow it down.",
      es: "Una mente que corre, da vueltas o no se apaga hace los impulsos más fuertes. Aquí hay formas de frenarla.",
    },
    intro: {
      en: "Early recovery can bring racing thoughts, replaying old events and worrying about the future. You cannot switch these off by willpower, but you can give the brain simpler things to do.",
      es: "La recuperación temprana puede traer pensamientos acelerados, repetir hechos pasados y preocuparse por el futuro. No puedes apagarlos con voluntad, pero sí darle a la mente cosas más simples que hacer.",
    },
    steps: [
      {
        en: "Name the loop. Say, “I am replaying,” or “I am worrying about the future.” Naming it loosens its grip.",
        es: "Nombra el bucle. Di: «Estoy repitiendo» o «Estoy preocupado por el futuro». Nombrarlo afloja su control.",
      },
      {
        en: "Write it down. Put the thoughts on paper, one line each, to get them out of your head.",
        es: "Escríbelo. Pon los pensamientos en papel, una línea por cada uno, para sacarlos de la cabeza.",
      },
      {
        en: "Give the mind one job: count backwards from 100 by sevens, or name objects in a room by colour.",
        es: "Dale a la mente un solo trabajo: cuenta hacia atrás desde 100 de siete en siete, o nombra objetos de una habitación por color.",
      },
      {
        en: "Limit input. Take a break from news, feeds and arguments for an hour.",
        es: "Limita lo que recibes. Descansa de noticias, redes y discusiones durante una hora.",
      },
      {
        en: "Decide one next action, however small, and do only that. Then decide the next.",
        es: "Decide una siguiente acción, por pequeña que sea, y haz solo eso. Luego decide la siguiente.",
      },
    ],
    closing: {
      en: "If racing thoughts keep you awake for days, or you have thoughts of self-harm, talk to a doctor or use Help now.",
      es: "Si los pensamientos acelerados te quitan el sueño durante días, o tienes pensamientos de autolesión, habla con un médico o usa «Ayuda ahora».",
    },
  },
  {
    slug: "calming-skills",
    topics: "all",
    order: 160,
    reviewed: true,
    title: {
      en: "Calming skills for the body",
      es: "Habilidades para calmar el cuerpo",
    },
    summary: {
      en: "Simple body-based steps that lower arousal fast: cool water, slow breath, muscle release.",
      es: "Pasos sencillos con el cuerpo que bajan la activación rápido: agua fría, respiración lenta, relajar los músculos.",
    },
    intro: {
      en: "When your body is in alarm, talking yourself down often fails. Changing physical signals first, such as temperature, breath and muscle tension, is usually faster.",
      es: "Cuando el cuerpo está en alarma, convencerte con palabras suele fallar. Cambiar primero las señales físicas, como la temperatura, la respiración y la tensión muscular, suele ser más rápido.",
    },
    steps: [
      {
        en: "Cool your face. Splash cold water on your face or hold a cold pack for 30 seconds.",
        es: "Enfría la cara. Échate agua fría en la cara o sostén una bolsa fría durante 30 segundos.",
      },
      {
        en: "Breathe slowly. Breathe in for 4, out for 6, for about a minute.",
        es: "Respira despacio. Inhala contando 4 y exhala contando 6, durante un minuto aproximado.",
      },
      {
        en: "Tense and release. Squeeze your hands or shoulders for five seconds, then let go fully. Repeat twice.",
        es: "Tensa y suelta. Aprieta las manos o los hombros durante cinco segundos y luego suelta por completo. Repite dos veces.",
      },
      {
        en: "Move. Walk briskly, climb stairs or do ten squats. Movement burns off stress hormones.",
        es: "Muévete. Camina rápido, sube escaleras o haz diez sentadillas. El movimiento ayuda a gastar las hormonas del estrés.",
      },
      {
        en: "Ground yourself. Press your feet into the floor and notice the support under you.",
        es: "Ancla el cuerpo. Presiona los pies contra el suelo y nota el apoyo que sientes.",
      },
    ],
    closing: {
      en: "Stop any exercise that makes you dizzy or short of breath. If you feel unsafe, use Help now.",
      es: "Deja cualquier ejercicio que te maree o te falte el aire. Si te sientes en peligro, usa «Ayuda ahora».",
    },
  },
  {
    slug: "mindfulness-meditation",
    topics: "all",
    order: 170,
    reviewed: true,
    title: {
      en: "Meditation for mindfulness",
      es: "Meditación para la atención plena",
    },
    summary: {
      en: "Mindfulness trains you to notice thoughts and urges without acting on them. Start with five minutes a day.",
      es: "La atención plena te enseña a notar pensamientos e impulsos sin actuar en ellos. Empieza con cinco minutos al día.",
    },
    intro: {
      en: "Meditation is not about emptying your mind. It is about noticing where your attention goes and bringing it back, again and again. That return is the practice, and it carries over to cravings.",
      es: "La meditación no consiste en vaciar la mente. Consiste en notar hacia dónde va tu atención y traerla de vuelta, una y otra vez. Ese regreso es la práctica, y sirve también con los antojos.",
    },
    steps: [
      {
        en: "Sit comfortably with your back supported. Close your eyes or lower your gaze.",
        es: "Siéntate cómodo con la espalda apoyada. Cierra los ojos o baja la mirada.",
      },
      {
        en: "Follow the breath. Notice the air at your nostrils or the rise and fall of your belly.",
        es: "Sigue la respiración. Nota el aire en las fosas nasales o el subir y bajar del abdomen.",
      },
      {
        en: "When your mind wanders, which it will, notice it kindly and return to the breath.",
        es: "Cuando la mente se vaya, y lo hará, notalo con amabilidad y vuelve a la respiración.",
      },
      {
        en: "Notice thoughts and urges as events in the mind: “there is a craving.” Watch them come and go without following them.",
        es: "Observa pensamientos e impulsos como sucesos de la mente: «hay un antojo». Míralos ir y venir sin seguirlos.",
      },
      {
        en: "End gently. Open your eyes, look around, and notice how you feel before you get up.",
        es: "Termina con suavidad. Abre los ojos, mira alrededor y nota cómo te sientes antes de levantarte.",
      },
    ],
    closing: {
      en: "Meditation can stir up hard feelings. If that happens, open your eyes and use a grounding step, or use Help now.",
      es: "La meditación puede despertar sentimientos difíciles. Si pasa, abre los ojos y usa un paso de anclaje, o usa «Ayuda ahora».",
    },
  },
  {
    slug: "grief-and-grief-therapy",
    topics: "all",
    order: 180,
    reviewed: true,
    title: {
      en: "Grief and grief therapy",
      es: "El duelo y la terapia de duelo",
    },
    summary: {
      en: "Recovery often brings grief for what was lost: time, relationships, health or a version of yourself. It needs room.",
      es: "La recuperación suele traer duelo por lo perdido: tiempo, relaciones, salud o una versión de ti. Necesita espacio.",
    },
    intro: {
      en: "Substance use often filled a need, so stopping can leave a gap and a sense of loss. Grief can come in waves, and it can look like sadness, anger, numbness or guilt. Naming it is the first step.",
      es: "El consumo a menudo cubría una necesidad, así que al dejarlo puede quedar un vacío y una sensación de pérdida. El duelo puede llegar en oleadas, y puede parecer tristeza, enojo, adormecimiento o culpa. Nombrarlo es el primer paso.",
    },
    steps: [
      {
        en: "Name what you lost. Write one line for each loss, without judging whether it is big enough to grieve.",
        es: "Nombra lo que perdiste. Escribe una línea por cada pérdida, sin juzgar si es lo bastante grande para llorarla.",
      },
      {
        en: "Let feelings come without deciding how you should feel. Allow sadness, anger and relief to coexist.",
        es: "Deja que los sentimientos lleguen sin decidir cómo deberías sentirte. Permite que la tristeza, el enojo y el alivio convivan.",
      },
      {
        en: "Talk about it with someone safe: a friend, a sponsor, a peer group or a counsellor.",
        es: "Habla de ello con alguien de confianza: un amigo, un padrino, un grupo de pares o un consejero.",
      },
      {
        en: "Mark what matters. Choose a small ritual, such as a letter, a walk or a candle, to honour what you lost.",
        es: "Marca lo que importa. Elige un pequeño ritual, como una carta, una caminata o una vela, para honrar lo perdido.",
      },
      {
        en: "Ask a professional about grief therapy if the loss feels stuck or interferes with daily life for weeks.",
        es: "Pregunta a un profesional por la terapia de duelo si la pérdida se siente estancada o afecta tu vida diaria durante semanas.",
      },
    ],
    closing: {
      en: "Grief can bring thoughts of self-harm or despair. If that happens, use Help now.",
      es: "El duelo puede traer pensamientos de autolesión o desesperanza. Si pasa, usa «Ayuda ahora».",
    },
  },
  {
    slug: "family-dos-and-donts",
    topics: "all",
    order: 190,
    reviewed: true,
    title: {
      en: "Family and friends: do and don't after treatment",
      es: "Familia y amigos: qué hacer y qué no hacer después del tratamiento",
    },
    summary: {
      en: "Simple ways loved ones can support recovery, and common mistakes to avoid.",
      es: "Formas sencillas en que tus seres queridos pueden apoyar la recuperación, y errores comunes que conviene evitar.",
    },
    intro: {
      en: "Families often want to help but do not know how. Steady, calm support helps most. Control, blame and constant checking usually make things harder for everyone.",
      es: "Las familias suelen querer ayudar pero no saben cómo. El apoyo constante y tranquilo es lo que más ayuda. El control, la culpa y la vigilancia constante suelen hacer las cosas más difíciles para todos.",
    },
    steps: [
      {
        en: "Do ask how they are doing, and listen without jumping in to fix it.",
        es: "Sí pregunta cómo están, y escucha sin intentar arreglarlo de inmediato.",
      },
      {
        en: "Don't search their room, bags or phone, or test them without their agreement.",
        es: "No registres su cuarto, sus bolsas ni su teléfono, ni los pongas a prueba sin su acuerdo.",
      },
      {
        en: "Do help with plans for meals, sleep, activity and meetings or appointments.",
        es: "Sí ayuda con planes de comidas, sueño, actividad y reuniones o citas.",
      },
      {
        en: "Don't bring up past mistakes in every argument. Name the current problem only.",
        es: "No saques errores pasados en cada discusión. Nombra solo el problema actual.",
      },
      {
        en: "Do keep your own support going: your own friends, counsellor or family group.",
        es: "Sí mantén tu propio apoyo: tus amigos, tu consejero o un grupo familiar.",
      },
      {
        en: "Don't make alcohol or drugs the centre of every visit, or keep them in the home if you can avoid it.",
        es: "No hagas del alcohol o las drogas el centro de cada visita, ni los tengas en casa si puedes evitarlo.",
      },
      {
        en: "Do agree on what you will do if a crisis happens, before it happens.",
        es: "Sí acuerden antes qué harán si ocurre una crisis.",
      },
      {
        en: "Don't give up on them after a slip. Respond calmly and return to the plan.",
        es: "No te rindas después de una recaída. Responde con calma y vuelve al plan.",
      },
    ],
    closing: {
      en: "If someone is in danger, call emergency services or use Help now.",
      es: "Si alguien está en peligro, llama a emergencias o usa «Ayuda ahora».",
    },
  },
];

export const THERAPIES: readonly Therapy[] = [
  {
    slug: "cbt",
    name: {
      en: "Cognitive behavioural therapy (CBT)",
      es: "Terapia cognitivo-conductual (TCC)",
    },
    summary: {
      en: "You work with a therapist to spot unhelpful thoughts and habits, and practise new ways of thinking and acting. It is often used for addiction, anxiety and depression.",
      es: "Trabajas con un terapeuta para identificar pensamientos y hábitos que no ayudan, y practicas nuevas formas de pensar y actuar. Se usa a menudo en adicciones, ansiedad y depresión.",
    },
    url: "https://www.nimh.nih.gov/health/topics/psychotherapies",
    source: "NIMH (US National Institute of Mental Health)",
    topics: "all",
    order: 10,
    verified: "2026-12-10",
  },
  {
    slug: "dbt",
    name: {
      en: "Dialectical behaviour therapy (DBT)",
      es: "Terapia dialéctico-conductual (TDC)",
    },
    summary: {
      en: "It teaches skills for handling strong emotions, getting through distress, staying present and getting on with others. It can help when feelings seem to run your choices.",
      es: "Enseña habilidades para manejar emociones fuertes, superar el malestar, mantenerte presente y llevarte bien con los demás. Puede ayudar cuando las emociones dirigen tus decisiones.",
    },
    url: "https://www.nami.org/about-mental-illness/treatments/psychotherapy/",
    source: "NAMI (National Alliance on Mental Illness)",
    topics: "all",
    order: 20,
    verified: "2026-12-10",
  },
  {
    slug: "motivational-interviewing",
    name: { en: "Motivational interviewing", es: "Entrevista motivacional" },
    summary: {
      en: "A supportive conversation style that helps you explore your own reasons for change and decide on your next step, without pressure.",
      es: "Un estilo de conversación de apoyo que te ayuda a explorar tus propios motivos para cambiar y a decidir tu siguiente paso, sin presión.",
    },
    url: "https://nida.nih.gov/publications/drugfacts/treatment-approaches-drug-addiction",
    source: "NIDA (US National Institute on Drug Abuse)",
    topics: "all",
    order: 30,
    verified: "2026-12-10",
  },
  {
    slug: "emdr",
    name: {
      en: "EMDR (eye movement desensitisation and reprocessing)",
      es: "EMDR (desensibilización y reprocesamiento por movimientos oculares)",
    },
    summary: {
      en: "A therapy used for trauma. You recall difficult memories in a guided way while following a back-and-forth movement or sound, to make them less distressing.",
      es: "Una terapia usada para el trauma. Recuerdas vivencias difíciles de forma guiada mientras sigues un movimiento o sonido de lado a lado, para que causen menos malestar.",
    },
    url: "https://www.ptsd.va.gov/understand_tx/emdr.asp",
    source: "US Department of Veterans Affairs, National Center for PTSD",
    topics: "all",
    order: 40,
    verified: "2026-12-10",
  },
  {
    slug: "family-therapy",
    name: { en: "Family therapy", es: "Terapia familiar" },
    summary: {
      en: "Sessions with family members or partners to improve communication, repair trust and build support at home.",
      es: "Sesiones con familiares o la pareja para mejorar la comunicación, reparar la confianza y crear apoyo en casa.",
    },
    url: "https://nida.nih.gov/publications/drugfacts/treatment-approaches-drug-addiction",
    source: "NIDA (US National Institute on Drug Abuse)",
    topics: "all",
    order: 50,
    verified: "2026-12-10",
  },
  {
    slug: "medication-assisted-treatment",
    name: {
      en: "Medication-assisted treatment",
      es: "Tratamiento asistido con medicamentos",
    },
    summary: {
      en: "For some substances, such as opioids, alcohol and nicotine, medicines can ease cravings or withdrawal. They work best with counselling and are prescribed by a doctor.",
      es: "Para algunas sustancias, como opioides, alcohol y nicotina, hay medicamentos que alivian los antojos o la abstinencia. Funcionan mejor con consejería y los receta un médico.",
    },
    url: "https://nida.nih.gov/publications/drugfacts/treatment-approaches-drug-addiction",
    source: "NIDA (US National Institute on Drug Abuse)",
    topics: SUBSTANCES,
    order: 60,
    verified: "2026-12-10",
  },
];

function matches(topics: AddictionSlug[] | "all", topic: AddictionSlug | null) {
  return !topic || topics === "all" || topics.includes(topic);
}

export function copingGuidesFor(
  topic: AddictionSlug | null,
  includeDrafts: boolean,
): CopingGuide[] {
  return COPING_GUIDES.filter(
    (g) => (includeDrafts || g.reviewed) && matches(g.topics, topic),
  ).sort((a, b) => a.order - b.order);
}

export function findCopingGuide(
  slug: string,
  includeDrafts: boolean,
): CopingGuide | undefined {
  return COPING_GUIDES.find(
    (g) => g.slug === slug && (includeDrafts || g.reviewed),
  );
}

export function therapiesFor(topic: AddictionSlug | null): Therapy[] {
  return THERAPIES.filter((t) => matches(t.topics, topic)).sort(
    (a, b) => a.order - b.order,
  );
}
