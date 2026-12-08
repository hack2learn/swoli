import type { LocalizedText } from "./types.ts";

/**
 * Short overdose guidance for the Help now page, written from the US CDC's "What to Do If You Think Someone Is
 * Overdosing" and SAMHSA's Overdose Prevention and Response Toolkit (both US government works, in the public
 * domain). The page credits them and links to the full guidance.
 */
export const OVERDOSE = {
  source: {
    name: "CDC Stop Overdose",
    url: "https://www.cdc.gov/stop-overdose/response/",
  },
  intro: {
    en: "It can be hard to tell whether someone is very high or overdosing. If you are not sure, treat it as an overdose.",
    es: "Puede ser difícil saber si alguien está muy intoxicado o tiene una sobredosis. Si no está seguro, trátelo como una sobredosis.",
  } satisfies LocalizedText,
  signs: [
    {
      en: "The person will not wake up or respond",
      es: "La persona no se despierta ni responde",
    },
    {
      en: "Slow, shallow or no breathing, or choking, gurgling or snoring sounds",
      es: "Respiración lenta, superficial o ausente, o sonidos de ahogo, gorgoteo o ronquido",
    },
    {
      en: "Lips or fingernails look blue, purple, pale or grey",
      es: "Los labios o las uñas se ven azules, morados, pálidos o grises",
    },
    {
      en: 'Very small "pinpoint" pupils',
      es: "Pupilas muy pequeñas, como puntitos",
    },
  ] satisfies LocalizedText[],
  steps: [
    {
      en: "Call the emergency number. Give naloxone (Narcan) if you have it.",
      es: "Llame al número de emergencias. Aplique naloxona (Narcan) si la tiene.",
    },
    {
      en: "Try to keep the person awake and breathing. If they are not breathing and you know how, give rescue breaths.",
      es: "Trate de mantener a la persona despierta y respirando. Si no respira y usted sabe cómo, dé respiraciones de rescate.",
    },
    {
      en: "If there is no response after 2 to 3 minutes, give another dose of naloxone.",
      es: "Si no hay respuesta después de 2 o 3 minutos, aplique otra dosis de naloxona.",
    },
    {
      en: "Lay the person on their side so they cannot choke.",
      es: "Acueste a la persona de lado para que no se ahogue.",
    },
    {
      en: "Stay until help arrives. Naloxone wears off, so the person still needs medical care.",
      es: "Quédese hasta que llegue la ayuda. El efecto de la naloxona pasa, así que la persona aún necesita atención médica.",
    },
  ] satisfies LocalizedText[],
  reassurance: {
    en: "Naloxone does not harm someone who is not overdosing on opioids.",
    es: "La naloxona no daña a quien no tiene una sobredosis de opioides.",
  } satisfies LocalizedText,
};
