const MEETINGS_URL = "https://nakorea.org/api/trpc/meeting.list";
const USER_AGENT = "SoberWayOfLife-importer/0.1 (+https://soberwayoflife.org)";

export interface KoreaNaMeeting {
  id?: number | string;
  meetingName?: string;
  weekday?: string;
  startTime?: string;
  region?: string | null;
  venue?: string | null;
  address?: string | null;
  format?: string | null;
  note?: string | null;
  isPublic?: boolean;
  isActive?: boolean;
  sourceUrl?: string | null;
}

export async function fetchKoreaNaMeetings(): Promise<KoreaNaMeeting[]> {
  const response = await fetch(MEETINGS_URL, {
    headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error(`Korea NA HTTP ${response.status}`);
  const body = (await response.json()) as {
    result?: { data?: { json?: unknown } };
  };
  const list = body.result?.data?.json;
  if (!Array.isArray(list)) throw new Error("Unexpected Korea NA response");
  return list as KoreaNaMeeting[];
}
