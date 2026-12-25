import type { SoberEvent } from "@swoli/resources";
import { authHeaders } from "./account";
import { API_ORIGIN } from "./origin";

export interface Meeting {
  id: number;
  name: string;
  weekday: number | null;
  startTime: string | null;
  durationMinutes: number | null;
  timezone: string | null;
  venue: string;
  locationName: string | null;
  address: string | null;
  city: string | null;
  region: string | null;
  country: string | null;
  latitude: number | null;
  longitude: number | null;
  distanceKm: number | null;
  fellowshipName: string | null;
  onlineUrl: string | null;
  onlinePhone: string | null;
  notes: string | null;
  languages?: string[];
  votes?: number;
  myVote?: number;
}

export interface SearchBody {
  ui: string;
  topic: string | null;
  q?: string;
  by?: "name";
  lat?: number;
  lng?: number;
  r?: number;
  day?: number[];
  when?: string;
  venue?: string;
  for?: string;
  lang?: string;
  fmt?: string[];
  now?: { weekday: number; time: string };
  page?: number;
}

export type FoundEvent = SoberEvent & {
  distanceKm?: number | null;
  before?: number | null;
};

export interface SearchResult {
  meetings: Meeting[];
  total: number;
  place: string | null;
  /** The results are meetings whose name contains `q` (it was not found as a place). */
  byName: boolean;
  /** Up to 5 meetings whose name contains `q`, shown above the place results. */
  named: { meetings: Meeting[]; total: number } | null;
  /**
   * Meeting marathons that answer the search and sort into this page. `before` is the id of the meeting
   * one precedes. Older servers send them on the first page only, without `before` or `distanceKm`.
   */
  events?: FoundEvent[];
}

export async function searchMeetings(body: SearchBody): Promise<SearchResult> {
  const res = await fetch(`${API_ORIGIN}/api/v1/meetings/search`, {
    method: "POST",
    headers: { "content-type": "application/json", ...authHeaders() },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(String(res.status));
  return (await res.json()) as SearchResult;
}

export async function fetchMeeting(id: string): Promise<Meeting> {
  const res = await fetch(
    `${API_ORIGIN}/api/v1/meetings/${encodeURIComponent(id)}`,
  );
  if (!res.ok) throw new Error(String(res.status));
  return ((await res.json()) as { meeting: Meeting }).meeting;
}

const DAYS = {
  en: [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
  ],
  es: [
    "Domingo",
    "Lunes",
    "Martes",
    "Miércoles",
    "Jueves",
    "Viernes",
    "Sábado",
  ],
};

export function dayNames(locale: string): string[] {
  return locale === "es" ? DAYS.es : DAYS.en;
}

export function whenLabel(m: Meeting, locale: string): string {
  const day = m.weekday != null ? dayNames(locale)[m.weekday] : "";
  return [day, m.startTime?.slice(0, 5)].filter(Boolean).join(" · ");
}

export function whereLabel(m: Meeting): string {
  return [m.locationName, m.address, m.city].filter(Boolean).join(", ");
}

export async function fetchLanguages(): Promise<string[]> {
  const res = await fetch(`${API_ORIGIN}/api/v1/meetings/languages`);
  if (!res.ok) throw new Error(String(res.status));
  return (
    (await res.json()) as { languages: { code: string }[] }
  ).languages.map((l) => l.code);
}

export function nowForSearch(): { weekday: number; time: string } {
  const d = new Date();
  return {
    weekday: d.getDay(),
    time: `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`,
  };
}
