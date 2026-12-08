import type { AddictionSlug } from "@swoli/db";
import type { Resource } from "../types.ts";

const VERIFIED = "2026-12-07";

interface Program {
  id: string;
  name: string;
  org?: string;
  url: string;
  en: string;
  es: string;
  topics: AddictionSlug[] | "all";
  audience?: Resource["audience"];
  note?: { en: string; es: string };
  languages?: string[];
  order: number;
}

/** Mutual-support fellowships and online communities. Meetings themselves are in the Meeting Finder. */
const programs: Program[] = [
  {
    id: "aa",
    name: "Alcoholics Anonymous",
    url: "https://www.aa.org/find-aa",
    en: "A fellowship of people who share their experience to help each other stay sober. Find in-person and online meetings, and read the literature online.",
    es: "Una comunidad de personas que comparten su experiencia para ayudarse a mantenerse sobrias. Encuentre reuniones presenciales y en línea, y lea la literatura en internet.",
    topics: ["alcohol"],
    languages: ["en", "es", "fr"],
    order: 1,
  },
  {
    id: "na",
    name: "Narcotics Anonymous",
    url: "https://www.na.org/meetingsearch/",
    en: "A fellowship for people recovering from drug addiction. Meeting search for in-person and virtual meetings worldwide.",
    es: "Una comunidad para personas en recuperación de la adicción a las drogas. Buscador de reuniones presenciales y virtuales en todo el mundo.",
    topics: ["narcotics", "cannabis"],
    languages: ["en", "es"],
    order: 2,
  },
  {
    id: "ca",
    name: "Cocaine Anonymous",
    url: "https://ca.org",
    en: "A fellowship for people recovering from cocaine and all other mind-altering substances, with online meetings around the clock.",
    es: "Una comunidad para personas en recuperación de la cocaína y de todas las demás sustancias que alteran la mente, con reuniones en línea a todas horas.",
    topics: ["narcotics"],
    languages: ["en"],
    order: 3,
  },
  {
    id: "cma",
    name: "Crystal Meth Anonymous",
    url: "https://www.crystalmeth.org",
    en: "A fellowship for people recovering from crystal meth addiction, with in-person and online meetings.",
    es: "Una comunidad para personas en recuperación de la adicción a la metanfetamina, con reuniones presenciales y en línea.",
    topics: ["narcotics"],
    note: {
      en: "Helpline: 855-METH-FREE (855-638-4373). Not a crisis line.",
      es: "Línea de ayuda: 855-METH-FREE (855-638-4373). No es una línea de crisis.",
    },
    languages: ["en", "es"],
    order: 4,
  },
  {
    id: "ma",
    name: "Marijuana Anonymous",
    url: "https://marijuana-anonymous.org",
    en: "A fellowship for people recovering from cannabis use disorder, with in-person and online meetings.",
    es: "Una comunidad para personas en recuperación del trastorno por consumo de cannabis, con reuniones presenciales y en línea.",
    topics: ["cannabis"],
    note: {
      en: "Call or text 1-800-766-6779.",
      es: "Llame o envíe un mensaje al 1-800-766-6779.",
    },
    languages: ["en", "es", "fr"],
    order: 5,
  },
  {
    id: "ga",
    name: "Gamblers Anonymous",
    url: "https://gamblersanonymous.org",
    en: "A fellowship for people recovering from compulsive gambling, with in-person, virtual and telephone meetings.",
    es: "Una comunidad para personas en recuperación del juego compulsivo, con reuniones presenciales, virtuales y por teléfono.",
    topics: ["gambling"],
    languages: ["en"],
    order: 6,
  },
  {
    id: "oa",
    name: "Overeaters Anonymous",
    url: "https://oa.org",
    en: "A fellowship for people recovering from compulsive eating, in more than 75 countries.",
    es: "Una comunidad para personas en recuperación de la comida compulsiva, en más de 75 países.",
    topics: ["food"],
    languages: ["en", "es"],
    order: 7,
  },
  {
    id: "slaa",
    name: "Sex and Love Addicts Anonymous",
    url: "https://slaafws.org",
    en: "A fellowship for people recovering from sex and love addiction, with free outreach pamphlets and audio.",
    es: "Una comunidad para personas en recuperación de la adicción al sexo y al amor, con folletos gratuitos y audio.",
    topics: ["sex-and-love"],
    languages: ["en", "es"],
    order: 8,
  },
  {
    id: "coda",
    name: "Co-Dependents Anonymous",
    url: "https://coda.org",
    en: "A fellowship for people who want healthy relationships and to recover from codependency.",
    es: "Una comunidad para personas que desean relaciones sanas y recuperarse de la codependencia.",
    topics: ["codependency"],
    languages: ["en", "es"],
    order: 9,
  },
  {
    id: "aca",
    name: "Adult Children of Alcoholics & Dysfunctional Families",
    url: "https://adultchildren.org",
    en: "A fellowship for adults who grew up in homes affected by alcoholism or other family dysfunction.",
    es: "Una comunidad para adultos que crecieron en hogares afectados por el alcoholismo u otra disfunción familiar.",
    topics: ["alcohol", "codependency"],
    audience: "both",
    languages: ["en", "es"],
    order: 10,
  },
  {
    id: "smart",
    name: "SMART Recovery",
    url: "https://www.smartrecovery.org",
    en: "Free, science-based, non-religious groups for any addiction, online and in person, plus a Family & Friends programme.",
    es: "Grupos gratuitos, científicos y no religiosos para cualquier adicción, en línea y presenciales, y un programa para familiares y amistades.",
    topics: "all",
    audience: "both",
    languages: ["en", "es"],
    order: 11,
  },
  {
    id: "lifering",
    name: "LifeRing Secular Recovery",
    url: "https://lifering.org",
    en: "Secular, abstinence-based, self-directed recovery with online and local meetings, a chat room and email groups.",
    es: "Recuperación laica, basada en la abstinencia y dirigida por uno mismo, con reuniones en línea y locales, sala de chat y grupos por correo.",
    topics: ["alcohol", "narcotics", "cannabis"],
    languages: ["en"],
    order: 12,
  },
  {
    id: "recovery-dharma",
    name: "Recovery Dharma",
    url: "https://recoverydharma.org",
    en: "Peer-led meetings that use Buddhist practice, meditation and self-inquiry to recover from any addiction. The book is free.",
    es: "Reuniones dirigidas por pares que usan la práctica budista, la meditación y la autoindagación para recuperarse de cualquier adicción. El libro es gratuito.",
    topics: "all",
    languages: ["en", "es", "de", "nl"],
    order: 13,
  },
  {
    id: "wfs",
    name: "Women for Sobriety",
    url: "https://www.womenforsobriety.org",
    en: "A positive, women-only programme (the New Life Program and its 13 Acceptance Statements), with free in-person and online meetings, and CARE groups for family and friends.",
    es: "Un programa positivo solo para mujeres (el Programa de Nueva Vida y sus 13 Declaraciones de Aceptación), con reuniones gratuitas presenciales y en línea, y grupos CARE para familiares y amistades.",
    topics: ["alcohol", "narcotics"],
    note: {
      en: "Any woman over 18 is welcome.",
      es: "Toda mujer mayor de 18 años es bienvenida.",
    },
    languages: ["en"],
    order: 14,
  },
  {
    id: "moderation-management",
    name: "Moderation Management",
    url: "https://moderation.org",
    en: "Support for people who want to cut back on their drinking rather than stop completely, with meetings, chats and forums.",
    es: "Apoyo para personas que quieren reducir su consumo de alcohol en vez de dejarlo por completo, con reuniones, chats y foros.",
    topics: ["alcohol"],
    languages: ["en"],
    order: 15,
  },
  {
    id: "in-the-rooms",
    name: "In The Rooms",
    url: "https://www.intherooms.com",
    en: "A free online recovery community with more than 150 live meetings a week across 12-step and other approaches. You need a free account.",
    es: "Una comunidad de recuperación en línea y gratuita con más de 150 reuniones en vivo por semana, de 12 pasos y de otros enfoques. Requiere una cuenta gratuita.",
    topics: "all",
    languages: ["en"],
    order: 16,
  },

  // ---- For families and friends ----
  {
    id: "al-anon",
    name: "Al-Anon Family Groups",
    url: "https://al-anon.org",
    en: "Support for the families and friends of people with a drinking problem, including Alateen for young people.",
    es: "Apoyo para las familias y amistades de personas con problemas con la bebida, incluido Alateen para jóvenes.",
    topics: ["alcohol"],
    audience: "family",
    languages: ["en", "es", "fr"],
    order: 20,
  },
  {
    id: "nar-anon",
    name: "Nar-Anon Family Groups",
    url: "https://www.nar-anon.org",
    en: "A 12-step programme for the families and friends of people with drug addiction.",
    es: "Un programa de 12 pasos para las familias y amistades de personas con adicción a las drogas.",
    topics: ["narcotics", "cannabis"],
    audience: "family",
    languages: ["en", "es"],
    order: 21,
  },
  {
    id: "gam-anon",
    name: "Gam-Anon",
    url: "https://www.gam-anon.org",
    en: "A fellowship for the families and friends of people with a gambling problem.",
    es: "Una comunidad para las familias y amistades de personas con problemas de juego.",
    topics: ["gambling"],
    audience: "family",
    note: {
      en: "US hotline: 844-475-4213.",
      es: "Línea en EE. UU.: 844-475-4213.",
    },
    languages: ["en"],
    order: 22,
  },
];

// The twelve-step fellowships are "fellowship". Other non-profit programmes are "nonprofit".
const NONPROFIT = new Set([
  "smart",
  "lifering",
  "recovery-dharma",
  "wfs",
  "moderation-management",
]);
const INDEPENDENT = new Set(["in-the-rooms"]);

export const PROGRAMS: Resource[] = programs.map((p) => ({
  id: `program-${p.id}`,
  type: "program",
  name: p.name,
  organization: p.org ?? p.name,
  origin: INDEPENDENT.has(p.id)
    ? "independent"
    : NONPROFIT.has(p.id)
      ? "nonprofit"
      : "fellowship",
  url: p.url,
  summary: { en: p.en, es: p.es },
  note: p.note,
  countries: ["*"],
  languages: p.languages ?? ["en"],
  topics: p.topics,
  audience: p.audience ?? "recovery",
  access: ["free"],
  order: p.order,
  verified: VERIFIED,
}));
