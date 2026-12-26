import type { Resource } from "../types.ts";

const VERIFIED = "2026-12-26";

/** Audio shows about addiction and recovery. We link to each show's own page; we never copy episodes or notes. */
export const PODCASTS: Resource[] = [
  {
    id: "recovery-elevator",
    type: "podcast",
    name: "Recovery Elevator",
    organization: "Paul Churchill",
    origin: "independent",
    url: "https://recoveryelevator.libsyn.com/",
    summary: {
      en: "Weekly interviews with people who have quit drinking, about life without alcohol, from newly sober to long-term recovery.",
      es: "Entrevistas semanales con personas que dejaron de beber, sobre la vida sin alcohol, desde los primeros días de sobriedad hasta la recuperación a largo plazo.",
    },
    countries: ["*"],
    languages: ["en"],
    topics: ["alcohol"],
    audience: "both",
    access: ["audio", "free"],
    order: 1,
    verified: VERIFIED,
  },
  {
    id: "sober-awkward",
    type: "podcast",
    name: "Sober Awkward",
    organization: "Victoria Vanstone and Ulrika Jonsson",
    origin: "independent",
    url: "https://www.soberawkward.com/",
    summary: {
      en: "Two hosts talk candidly about sobriety, motherhood, anxiety and identity, with guests. Award-winning, from Australia.",
      es: "Dos anfitrionas hablan con franqueza sobre la sobriedad, la maternidad, la ansiedad y la identidad, con invitados. Premiado, de Australia.",
    },
    countries: ["*"],
    languages: ["en"],
    topics: ["alcohol"],
    audience: "both",
    access: ["audio", "free"],
    order: 2,
    verified: VERIFIED,
  },
  {
    id: "talkin-trash",
    type: "podcast",
    name: "Talkin' Trash Addiction Recovery Podcast",
    organization: "Talkin' Trash",
    origin: "nonprofit",
    url: "https://trash-podcast.com/",
    summary: {
      en: "Recovery support and mental health awareness, with hosts in recovery talking about addiction and their own journeys.",
      es: "Apoyo para la recuperación y concienciación sobre la salud mental, con anfitriones en recuperación que hablan de la adicción y de sus propios procesos.",
    },
    countries: ["*"],
    languages: ["en"],
    topics: "all",
    audience: "both",
    access: ["audio", "free"],
    order: 3,
    verified: VERIFIED,
  },
];
