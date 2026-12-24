import type { LocalizedText } from "../types.ts";

/**
 * Passages from the book Recovery Dharma, shown in full on the Resources page and the home page, one a day.
 *
 * The English is from the second edition (2023); the Spanish is from Recovery Dharma Global's Spanish
 * translation ("Dharma de Recuperación"). Both are © Recovery Dharma Inc. and published under the Creative
 * Commons Attribution-NonCommercial-ShareAlike 4.0 International licence (CC BY-NC-SA 4.0). Each passage
 * below is an unchanged excerpt, quoted word for word.
 *
 * Under that licence this collection of excerpts is shared under the same licence (CC BY-NC-SA 4.0), must
 * credit Recovery Dharma, and may not be used for commercial purposes. The English and Spanish editions
 * are different drafts, so a Spanish passage can differ a little from its English pair.
 *
 * To add a passage, copy it exactly from the book, keep it short (a sentence or three), and check that the
 * English and Spanish say the same thing. Do not edit the wording.
 */
export interface Passage {
  id: string;
  /** The part of the book it comes from. */
  section: LocalizedText;
  text: LocalizedText;
}

export const PASSAGE_SOURCE = {
  name: "Recovery Dharma",
  bookUrl: "https://recoverydharma.org/book/",
  licenceName: "CC BY-NC-SA 4.0",
  licenceUrl: {
    en: "https://creativecommons.org/licenses/by-nc-sa/4.0/",
    es: "https://creativecommons.org/licenses/by-nc-sa/4.0/deed.es",
  } satisfies LocalizedText,
  /** The credit shown with every passage. */
  credit: {
    en: "From Recovery Dharma (second edition, 2023), © Recovery Dharma Inc., used under the Creative Commons licence below. An unchanged excerpt.",
    es: "De Dharma de Recuperación (traducción al español, 2023), © Recovery Dharma Inc., usado bajo la licencia Creative Commons indicada abajo. Un extracto sin cambios.",
  } satisfies LocalizedText,
};

export const PASSAGES: Passage[] = [
  {
    id: "first-truth-familiar",
    section: { en: "The First Noble Truth", es: "La Primera Noble Verdad" },
    text: {
      en: "As people who have struggled with addiction, we’re already intimately familiar with the truth of suffering. Even if we’ve never heard of the Buddha, at some level we already understand the core of the teachings: that in this life, there is suffering. It can be incredibly liberating to hear this said so plainly and directly.",
      es: "Como personas que hemos luchado con la adicción, ya estamos íntimamente familiarizados con la verdad del sufrimiento. Incluso, aun cuando nunca hubiésemos oído hablar del Buda, hasta cierto nivel ya comprendemos el núcleo de sus enseñanzas: que en esta vida hay sufrimiento. Puede ser increíblemente liberador escuchar esto de manera simple y directa.",
    },
  },
  {
    id: "first-truth-map",
    section: { en: "The First Noble Truth", es: "La Primera Noble Verdad" },
    text: {
      en: "Like a map that shows us the path, these truths help us find our way in recovery.",
      es: "Como si fuera un mapa que muestra el camino, estas verdades nos ayudan a encontrar nuestro camino a la recuperación.",
    },
  },
  {
    id: "first-truth-willpower",
    section: { en: "The First Noble Truth", es: "La Primera Noble Verdad" },
    text: {
      en: "We’ve used every kind of willpower, bargaining, planning, and magical thinking; each time imagining the result would be different, and blaming ourselves when it turned out the same.",
      es: "Hemos utilizado todo tipo de poder de la voluntad, hemos negociado, hecho planes y pensando mágicamente, imaginando que esta vez el resultado sí será diferente y haciéndonos daño al ver que sigue en lo mismo.",
    },
  },
  {
    id: "first-truth-liberation",
    section: { en: "The First Noble Truth", es: "La Primera Noble Verdad" },
    text: {
      en: "Liberation comes when we gain a clear understanding of where our real power lies, and when we are throwing it away.",
      es: "La liberación llega cuando alcanzamos una comprensión clara de dónde radica nuestro verdadero poder y hacia dónde es que lo estamos desechando.",
    },
  },
  {
    id: "first-truth-trauma",
    section: { en: "The First Noble Truth", es: "La Primera Noble Verdad" },
    text: {
      en: "Our trauma is not our fault, but healing from it is our responsibility, and our right.",
      es: "No es nuestra culpa nuestro trauma, pero curarlo es nuestra responsabilidad y nuestro derecho.",
    },
  },
  {
    id: "second-truth-want",
    section: { en: "The Second Noble Truth", es: "La Segunda Noble Verdad" },
    text: {
      en: "We don’t suffer because of the way things are, but because we want — or think we “need” — those things to be different.",
      es: "No sufrimos por cómo son las cosas, sino porque queremos o pensamos que “necesitamos” que esas cosas sean diferentes.",
    },
  },
  {
    id: "second-truth-relief",
    section: { en: "The Second Noble Truth", es: "La Segunda Noble Verdad" },
    text: {
      en: "We go through this suffering again and again because substances or behaviors can only give us temporary relief to our pain, our unhappiness, and our lost or damaged sense of self.",
      es: "Una y otra vez volvemos a este sufrimiento, porque las substancias y los comportamientos sólo pueden darnos un alivio temporal a nuestro dolor, a nuestra infelicidad, a nuestro perdido o dañado sentido del sí mismo.",
    },
  },
  {
    id: "second-truth-craving",
    section: { en: "The Second Noble Truth", es: "La Segunda Noble Verdad" },
    text: {
      en: "We experience craving like a thirst, an unsatisfied longing, and it can become a driving force in our lives. If craving goes beyond simple desire, which is a natural part of life, it often leads us to fixation, obsession, and the delusional belief that we can’t be happy without getting what we crave.",
      es: "Experimentamos el deseo como una sed, como una nostalgia insatisfecha que puede volverse una fuerza que maneje nuestras vidas. Si el ansia por algo va más allá del simple deseo (que es una parte natural de la vida) suele llevarnos a la fijación, a la obsesión, y a la creencia engañada de que no podremos ser felices, si no conseguimos lo que anhelamos.",
    },
  },
  {
    id: "second-truth-circumstances",
    section: { en: "The Second Noble Truth", es: "La Segunda Noble Verdad" },
    text: {
      en: "Conditions or circumstances in and of themselves don’t cause suffering. They can cause pain or unpleasant experiences, but we add suffering on top of this when we think we “need” those circumstances to be different.",
      es: "Las condiciones o circunstancias, dentro o fuera de nosotros, no causan sufrimiento. Pueden causar dolor o experiencias molestas, pero nosotros les añadimos el sufrimiento cuando pensamos que “necesitamos” que esas circunstancias sean diferentes.",
    },
  },
  {
    id: "third-truth-torn",
    section: { en: "The Third Noble Truth", es: "La Tercera Noble Verdad" },
    text: {
      en: "When we come to understand the nature of our craving and realize that all our experiences are temporary by nature, we can begin a more skillful way to live with the dissatisfaction that is part of being human. We don’t need to be torn apart by our thoughts and feelings that say, “I have to have more of that,” or “I’ll do anything to get rid of this.”",
      es: "Cuando llegamos a comprender la naturaleza de nuestros deseos y nos damos cuenta, que todas nuestras experiencias son por naturaleza transitorias; podremos empezar a vivir más hábilmente con la insatisfacción, que es parte de la vida humana. No necesitamos ser despedazados por nuestros pensamientos y sentimientos que dicen: “Tengo que tener más de eso” o “Haré lo que sea para deshacerme de eso”.",
    },
  },
  {
    id: "third-truth-choose",
    section: { en: "The Third Noble Truth", es: "La Tercera Noble Verdad" },
    text: {
      en: "We may not be able to control anything “out there,” but we can learn to choose what we think, say, and do.",
      es: "Puede ocurrir que no controlamos nada “allá afuera”, pero podemos aprender a escoger lo que pensamos, decimos y hacemos.",
    },
  },
  {
    id: "third-truth-freedom",
    section: { en: "The Third Noble Truth", es: "La Tercera Noble Verdad" },
    text: {
      en: "This is the true empowerment and freedom of recovery — recognizing that happiness and suffering are up to us, based on how we choose to respond to our experiences.",
      es: "Este es el verdadero empoderamiento y la libertad de la recuperación: reconocer que la felicidad y el sufrimiento dependen totalmente de nosotros, basados en cómo decidimos responder a nuestras experiencias.",
    },
  },
  {
    id: "third-truth-letting-go",
    section: { en: "The Third Noble Truth", es: "La Tercera Noble Verdad" },
    text: {
      en: "Notice that the craving doesn’t last and that there’s a little sense of relief when you let it pass.",
      es: "Observa que el deseo no dura mucho y que tienes una pequeña sensación de alivio cuando lo dejas pasar.",
    },
  },
  {
    id: "fourth-truth-own-way",
    section: { en: "The Fourth Noble Truth", es: "La Cuarta Noble Verdad" },
    text: {
      en: "Each of us will understand and practice each aspect of this Eightfold Path in our own way. We develop our wisdom, ethical practice, and concentration as far as we can in any given moment.",
      es: "A su manera, cada uno de nosotros comprenderá y practicará cada aspecto de este Sendero Óctuple. En cada momento, desarrollamos lo mejor que podamos nuestra sabiduría, nuestra práctica ética y concentración.",
    },
  },
  {
    id: "fourth-truth-capacity",
    section: { en: "The Fourth Noble Truth", es: "La Cuarta Noble Verdad" },
    text: {
      en: "The Eightfold Path is a way of life that each of us follows and practices to the best of our current understanding and capacity.",
      es: "El Camino Óctuple es una forma de vida que cada uno de nosotros sigue y practica lo mejor que puede, según su actual comprensión y capacidad.",
    },
  },
  {
    id: "wise-understanding-attention",
    section: { en: "Wise Understanding", es: "Comprensión sabia" },
    text: {
      en: "By paying attention to our actions and the results of those actions, we can begin to change where our choices are leading.",
      es: "Si ponemos atención a nuestras acciones y a sus resultados, podemos empezar a cambiar hacia dónde nos llevan nuestras decisiones.",
    },
  },
  {
    id: "wise-understanding-engage",
    section: { en: "Wise Understanding", es: "Comprensión sabia" },
    text: {
      en: "As we engage in the world, rather than withdraw from it, we can use Wise Understanding to live without clinging, attachment, or craving.",
      es: "Como personas que participamos del mundo en lugar de retirarnos de él, podemos utilizar la Sabia Comprensión para vivir sin aferrarnos, sin apegos, ni antojos.",
    },
  },
  {
    id: "sangha-present",
    section: { en: "Community: Sangha", es: "Comunidad: la Sangha" },
    text: {
      en: "Recovery begins when we learn to pay attention to and investigate experience in the present moment.",
      es: "La recuperación comienza cuando aprendemos a prestarle atención al momento presente y a investigar dicha experiencia.",
    },
  },
  {
    id: "sangha-support",
    section: { en: "Community: Sangha", es: "Comunidad: la Sangha" },
    text: {
      en: "It’s with the support of others that so many of us have found relief from the suffering and isolation brought on by our addictions. It’s through being of service that we’ve been able to get out of our own heads and experience a more sustainable and authentic joy than our addictions have provided.",
      es: "Pero es con el apoyo de otros que muchos de nosotros hemos encontrado alivio al sufrimiento y al aislamiento al que nos llevan nuestras adicciones. Y es a través de estar en servicio que podemos salirnos de nuestras propias cabezas y experimentar una alegría más sostenible e integral que la que nuestras adicciones nos dan.",
    },
  },
  {
    id: "sangha-not-alone",
    section: { en: "Community: Sangha", es: "Comunidad: la Sangha" },
    text: {
      en: "And through sharing our experience and listening to what others have to say, we can see how we’re not alone in a lot of our challenges. This can come as a welcome surprise after years of suffering shame and feeling like an outcast.",
      es: "Además, al compartir nuestra experiencia y escuchar a lo que los otros quieren decir, podemos ver que no estamos solos en muchos de nuestros retos. Esto puede aparecer como una bienvenida de sorpresa luego de años de sufrir vergüenza y de sentirse como un marginado.",
    },
  },
  {
    id: "sangha-pass",
    section: { en: "Community: Sangha", es: "Comunidad: la Sangha" },
    text: {
      en: "No one is required to speak or participate in meetings; passing is always an option when it comes time to share.",
      es: "A nadie se le pide que hable o que participe en las reuniones: pasar el turno es siempre una opción cuando es momento de compartir.",
    },
  },
  {
    id: "sangha-no-belief",
    section: { en: "Community: Sangha", es: "Comunidad: la Sangha" },
    text: {
      en: "There’s never any requirement to believe in anything, to identify yourself in any way, much less to become a Buddhist or serious practitioner. The wisdom and tools are available to everyone, wherever they are on their path.",
      es: "No se requiere que creas en nada, ni que te identifiques de alguna manera, mucho menos, volverte budista o ser un practicante más dedicado. La sabiduría y las herramientas están disponibles para todos donde quiera que se encuentren en el sendero.",
    },
  },
  {
    id: "sangha-online",
    section: { en: "Community: Sangha", es: "Comunidad: la Sangha" },
    text: {
      en: "However you find them, trust that there are wise friends and a sangha out there for you.",
      es: "Sea como sea que las encuentres, confía en que allí hay amigos sabios y sangha para ti.",
    },
  },
  {
    id: "connection-wander",
    section: { en: "Isolation and Connection", es: "Aislamiento y conexión" },
    text: {
      en: "We wander around, feeling as though we’re not quite whole, because our addictions feed our isolation and loneliness.",
      es: "Vagamos por todos lados, sintiendo que no estamos del todo completos porque nuestras adicciones alimentan nuestro aislamiento y nuestra soledad.",
    },
  },
  {
    id: "connection-paradox",
    section: { en: "Isolation and Connection", es: "Aislamiento y conexión" },
    text: {
      en: "The paradox is that it’s in that kind of space, where we’re accepted as we are, that we can begin to let go of our reflex to hide.",
      es: "Lo paradójico es que es en ese tipo de espacios donde somos aceptados tal como somos y donde podemos empezar a soltar el reflejo de escondernos.",
    },
  },
  {
    id: "connection-isolate",
    section: { en: "Isolation and Connection", es: "Aislamiento y conexión" },
    text: {
      en: "Whatever reasons we had to isolate, we got to a point where it stopped serving us. The substances and behaviors we used to protect ourselves began to harm ourselves and others. We drove people away to be safe, and as a result we became even more lonely.",
      es: "Cualquiera que fueran las razones para tener que aislarnos, llegamos a un punto en que estas dejaron de ayudarnos. Las sustancias y las conductas que usamos para protegernos empezaron a hacernos daño a nosotros y a los demás. Alejamos a la gente para sentirnos seguros y el resultado fue que nos volvimos todavía más solitarios.",
    },
  },
  {
    id: "connection-air",
    section: { en: "Isolation and Connection", es: "Aislamiento y conexión" },
    text: {
      en: "We’re connected to other people through the way we interact, through the air we share, through our existence together in nature.",
      es: "Estamos conectados con las demás personas por la forma en como interactuamos, por el aire que respiramos, por nuestra existencia juntos en la naturaleza.",
    },
  },
  {
    id: "connection-let-in",
    section: { en: "Isolation and Connection", es: "Aislamiento y conexión" },
    text: {
      en: "Sangha, in a very broad sense, means being willing to let other people in, to let them matter. To do that, we have to be willing to allow other people to let us in.",
      es: "La Sangha en un sentido muy amplio, significa querer que otros entren en tu vida, que se vuelvan importantes para ti. Para hacer eso tenemos que desear que otras personas nos dejen entrar en sus vidas.",
    },
  },
  {
    id: "friends-real",
    section: { en: "Wise Friends", es: "Amigos sabios" },
    text: {
      en: "When we see people committing to be who they truly are, with all their imperfections and their longing to be free, our hearts naturally begin to open because their realness allows us to be more real.",
      es: "Cuando vemos personas comprometidas a ser lo que ellas de verdad son, con todas sus imperfecciones y su anhelo de ser libres, nuestros corazones comienzan a abrirse de manera natural, porque su autenticidad nos ayuda a ser más reales.",
    },
  },
  {
    id: "friends-vulnerable",
    section: { en: "Wise Friends", es: "Amigos sabios" },
    text: {
      en: "In their vulnerability, our wise, admirable friends give us the freedom to be vulnerable ourselves and to speak our own truths.",
      es: "Al mostrarnos su vulnerabilidad, nuestros sabios y admirables amigos nos dan la libertad para permitirnos ser vulnerables y hablar nuestras propias verdades.",
    },
  },
  {
    id: "friends-keep-going",
    section: { en: "Wise Friends", es: "Amigos sabios" },
    text: {
      en: "So our sangha becomes the place where we are supported and encouraged to stay on the path, even when it’s challenging or our progress seems stuck. Our wise friends are, often without words, telling us that if we keep going, so will they.",
      es: "Es así como nuestra Sangha se convierte en el lugar en donde somos apoyados y motivados para permanecer en el sendero, incluso cuando está siendo complicado o cuando nuestro progreso parece estancado. Nuestros sabios amigos nos están diciendo, sin necesidad de palabras, que si nosotros continuamos también ellos lo van a hacer.",
    },
  },
  {
    id: "reaching-impossible",
    section: { en: "Reaching Out", es: "Pedir ayuda" },
    text: {
      en: "For many of us in early recovery, asking for help feels almost impossible. But we have found, as difficult as it can be, that it can literally save our lives and that with practice it becomes easier.",
      es: "Para muchos de nosotros se siente casi imposible pedir ayuda al estar empezando la recuperación. Pero también hemos encontrado que por difícil que ello pueda ser, hacerlo puede literalmente salvar nuestras vidas y que con la práctica se volverá más fácil de hacer.",
    },
  },
  {
    id: "reaching-through",
    section: { en: "Reaching Out", es: "Pedir ayuda" },
    text: {
      en: "However, even if asking for help may not always get us what we want, it will always help get us through.",
      es: "Sin embargo, si pedir ayuda no puede siempre llevarnos a lo que queremos, siempre nos ayudará a salir adelante.",
    },
  },
  {
    id: "reaching-pain",
    section: { en: "Reaching Out", es: "Pedir ayuda" },
    text: {
      en: "We come to see clearly that those around us feel more pain watching us struggle alone than they would if we let them in.",
      es: "Con claridad llegamos a darnos cuenta de que los que nos rodean sienten más dolor al observarnos luchando solos, que lo que sufrirían si los dejáramos entrar en nosotros.",
    },
  },
  {
    id: "reaching-loving-heart",
    section: { en: "Reaching Out", es: "Pedir ayuda" },
    text: {
      en: "We practice compassion for all beings, including ourselves, to see the truth beneath those fears — that there is a loving and lovable heart within all of us.",
      es: "Practicamos la compasión por todos los seres, incluyéndonos a nosotros mismos, para ver la verdad que hay tras esos temores: que dentro de nosotros hay un corazón que ama y que quiere ser amado.",
    },
  },
  {
    id: "reaching-not-selfish",
    section: { en: "Reaching Out", es: "Pedir ayuda" },
    text: {
      en: "So, in view of our own suffering and the pain we can cause to those closest to us, we can see that asking for help is not selfish. In fact, it is an act of great compassion to ourselves and others.",
      es: "Entonces, al ver nuestro propio sufrimiento y el dolor que podemos causar a los más cercanos a nosotros, nos damos cuenta que pedir ayuda no es egoísta. De hecho, es un acto de gran compasión con nosotros y los demás.",
    },
  },
  {
    id: "reaching-not-broken",
    section: { en: "Reaching Out", es: "Pedir ayuda" },
    text: {
      en: "Through listening at meetings and sharing our own experiences, we begin to see how we’re not uniquely broken or flawed.",
      es: "Gracias al escuchar a otros en las reuniones y a compartir nuestras propias experiencias, empezamos a ver que no únicamente estamos rotos o defectuosos.",
    },
  },
  {
    id: "reaching-shared-burdens",
    section: { en: "Reaching Out", es: "Pedir ayuda" },
    text: {
      en: "There is great truth in the cliché that burdens are lighter when they’re shared. Most of us felt as if an enormous weight had been removed from our shoulders when we made the choice to not be alone with our problems anymore.",
      es: "En general, hay mucho de verdad en el cliché de que las cargas son menos pesadas cuando se comparten. Muchos de nosotros hemos sentido que una terrible carga en nuestros hombros ha sido removida cuando hemos decidido no seguir cargando solos con nuestros problemas.",
    },
  },
  {
    id: "reaching-credit",
    section: { en: "Reaching Out", es: "Pedir ayuda" },
    text: {
      en: "Try to notice these changes as they arise, and give yourself credit for taking steps that are often difficult.",
      es: "Procura ser consciente de estos cambios en la medida en que surgen y date crédito por dar pasos que suelen ser difíciles.",
    },
  },
  {
    id: "reaching-time",
    section: { en: "Reaching Out", es: "Pedir ayuda" },
    text: {
      en: "It takes time to lift those veils, to dig through those layers in order to break those habits and begin to see clearly. For many of us, it takes time to be able to trust ourselves.",
      es: "Toma tiempo correr esos velos, excavar a través de esas capas para romper esos hábitos y empezar a ver con mayor claridad. A muchos nos toma tiempo ser capaces de volver a creer en nosotros.",
    },
  },
];

/** The UTC day number (days since 1970-01-01). Shared by every daily reading. */
export function utcDayNumber(date: Date): number {
  return Math.floor(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) /
      86_400_000,
  );
}

/** The passage for a day. Everyone sees the same one, and it changes at midnight UTC. */
export function passageForDay(date: Date = new Date()): Passage {
  return PASSAGES[utcDayNumber(date) % PASSAGES.length]!;
}

/** The General reading's day, 1–365. Changes at midnight UTC. */
export function dailyReadingDay(date: Date = new Date()): number {
  return (utcDayNumber(date) % 365) + 1;
}
