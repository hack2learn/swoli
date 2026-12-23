import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  ACTIVITIES,
  ACTIVITY_CITIES,
  COPING_GUIDES,
  EMERGENCY_NUMBERS,
  EVENTS,
  THERAPIES,
} from "@swoli/resources";

export const SCHEMA_VERSION = 1;
export const CONTENT_ORIGIN = "https://beta.soberwayoflife.org";
const KEY = "swoli-content";

export interface Content {
  schemaVersion: number;
  version: string;
  activities: typeof ACTIVITIES;
  activityCities: typeof ACTIVITY_CITIES;
  copingGuides: typeof COPING_GUIDES;
  therapies: typeof THERAPIES;
  events: typeof EVENTS;
  emergencyNumbers: typeof EMERGENCY_NUMBERS;
}

/** The copy shipped inside the app, used on first launch and offline. */
export const BUNDLED: Content = {
  schemaVersion: SCHEMA_VERSION,
  version: "bundled",
  activities: ACTIVITIES,
  activityCities: ACTIVITY_CITIES,
  copingGuides: COPING_GUIDES,
  therapies: THERAPIES,
  events: EVENTS,
  emergencyNumbers: EMERGENCY_NUMBERS,
};

/** Accepts only content in the schema this build understands. */
export function isValidContent(value: unknown): value is Content {
  if (!value || typeof value !== "object") return false;
  const c = value as Record<string, unknown>;
  return (
    c.schemaVersion === SCHEMA_VERSION &&
    typeof c.version === "string" &&
    Array.isArray(c.activities) &&
    Array.isArray(c.activityCities) &&
    Array.isArray(c.copingGuides) &&
    Array.isArray(c.therapies) &&
    Array.isArray(c.events) &&
    Array.isArray(c.emergencyNumbers)
  );
}

export async function loadStored(): Promise<Content> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    return isValidContent(parsed) ? parsed : BUNDLED;
  } catch {
    return BUNDLED;
  }
}

/** Downloads newer content if published. Any failure keeps the current copy. */
export async function refresh(current: Content): Promise<Content> {
  try {
    const pointer = (await (
      await fetch(`${CONTENT_ORIGIN}/content/latest.json`)
    ).json()) as { schemaVersion?: number; version?: string; path?: string };
    if (
      pointer.schemaVersion !== SCHEMA_VERSION ||
      !pointer.version ||
      pointer.version === current.version ||
      !pointer.path?.startsWith("/content/")
    )
      return current;
    const next: unknown = await (
      await fetch(`${CONTENT_ORIGIN}${pointer.path}`)
    ).json();
    if (!isValidContent(next)) return current;
    await AsyncStorage.setItem(KEY, JSON.stringify(next));
    return next;
  } catch {
    return current;
  }
}
