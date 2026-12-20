/** One meeting in the committed A.A. Korea snapshot (Korean offline/online and English listings). */
export interface KoreaAaRecord {
  id: string;
  name: string;
  /** 0 = Sunday ... 6 = Saturday. */
  weekday: number;
  startTime: string;
  venue: "in_person" | "online" | "hybrid";
  language: "ko" | "en";
  meetingType: "open" | "closed" | "variable" | null;
  sourceName: string;
  sourceUrl: string;
  address?: string | null;
  city?: string | null;
  region?: string | null;
  locationName?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  onlineUrl?: string | null;
  durationMinutes?: number | null;
  notes?: string | null;
  formats?: string[] | null;
  approximate?: boolean;
}

export interface KoreaAaSnapshot {
  offline: KoreaAaRecord[];
  online: KoreaAaRecord[];
  english: KoreaAaRecord[];
}

const WEEKDAYS: Record<string, number> = {
  일: 0,
  월: 1,
  화: 2,
  수: 3,
  목: 4,
  금: 5,
  토: 6,
};

/** Reads the `groups` array embedded in the Next.js RSC payload of the nationwide page. */
export function parseOfflinePage(html: string): KoreaAaRecord[] {
  const chunks = /self\.__next_f\.push\((.*?)\)<\/script>/gs;
  let flight = "";
  for (const match of html.matchAll(chunks)) {
    try {
      const part = JSON.parse(match[1]!) as unknown[];
      if (typeof part[1] === "string") flight += part[1];
    } catch {
      // A non-JSON chunk is not part of the meeting data.
    }
  }
  const key = flight.indexOf('"groups":');
  if (key < 0) throw new Error("A.A. Korea page has no meeting groups");
  const start = flight.indexOf("[", key);
  let depth = 0;
  let end = -1;
  let inString = false;
  let escaped = false;
  for (let i = start; i < flight.length; i++) {
    const ch = flight[i]!;
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === "[") depth++;
    else if (ch === "]" && --depth === 0) {
      end = i + 1;
      break;
    }
  }
  if (end < 0) throw new Error("A.A. Korea meeting array is incomplete");
  const groups = JSON.parse(flight.slice(start, end)) as {
    area: string;
    meetings: {
      id: string;
      day_of_week: string;
      time: string;
      group_name: string;
      address: string;
      location: string | null;
      meeting_type: string;
      latitude: number;
      longitude: number;
      is_active: boolean;
    }[];
  }[];

  const records: KoreaAaRecord[] = [];
  for (const group of groups) {
    for (const m of group.meetings) {
      const weekday = WEEKDAYS[m.day_of_week];
      if (!m.is_active || weekday == null) continue;
      records.push({
        id: m.id,
        name: m.group_name,
        weekday,
        startTime: m.time,
        venue: "in_person",
        language: "ko",
        meetingType:
          m.meeting_type === "open" ||
          m.meeting_type === "closed" ||
          m.meeting_type === "variable"
            ? m.meeting_type
            : null,
        sourceName: "A.A. Korea",
        sourceUrl: "https://aakorea.org/meetings/nationwide",
        address: m.address,
        locationName: m.location,
        region: group.area,
        latitude: m.latitude,
        longitude: m.longitude,
      });
    }
  }
  return records;
}

const ONLINE_HEADING: Record<string, number> = {
  월요일: 1,
  화요일: 2,
  수요일: 3,
  목요일: 4,
  금요일: 5,
  토요일: 6,
  일요일: 0,
};

/** Reads the markdown tables of the online meetings page (as returned by the site reader). */
export function parseOnlinePage(markdown: string): KoreaAaRecord[] {
  const records: KoreaAaRecord[] = [];
  const ids = new Set<string>();
  let weekday: number | undefined;
  for (const line of markdown.split(/\r?\n/)) {
    const heading = line.match(/^##\s+(\S+)\s*$/);
    if (heading) {
      weekday = ONLINE_HEADING[heading[1]!];
      continue;
    }
    if (weekday === undefined) continue;
    const row = line.match(
      /^\|\s*(\d{2}:\d{2})\s*\|\s*\[([^\]]+)\]\((https?:\/\/[^\s)]+)[^)]*\)\s*\|\s*(.*?)\s*\|\s*$/,
    );
    if (!row) continue;
    const [, startTime, name, onlineUrl, note] = row;
    if (!startTime || !name || !onlineUrl) continue;
    const base = `online-${weekday}-${startTime.replace(":", "")}-${name}`;
    let id = base;
    for (let n = 2; ids.has(id); n++) id = `${base}-${n}`;
    ids.add(id);
    records.push({
      id,
      name,
      weekday,
      startTime,
      venue: "online",
      language: "ko",
      meetingType: note?.includes("비공개") ? "closed" : "open",
      sourceName: "A.A. Korea",
      sourceUrl: "https://aakorea.org/meetings/online",
      onlineUrl,
    });
  }
  return records;
}
