import snapshot from "../../data/korea-aa.json";
import type { NormalizedMeeting } from "../normalize.ts";
import { normalizeKoreaAaMeeting } from "./normalize.ts";
import type { KoreaAaRecord, KoreaAaSnapshot } from "./parse.ts";

/** Reads all listings in the committed A.A. Korea snapshot (Korean offline/online and English). */
export function loadKoreaAaMeetings(): NormalizedMeeting[] {
  const data = snapshot as KoreaAaSnapshot;
  return [...data.offline, ...data.online, ...data.english]
    .map((raw) => normalizeKoreaAaMeeting(raw as KoreaAaRecord))
    .filter((row): row is NormalizedMeeting => row !== null);
}
