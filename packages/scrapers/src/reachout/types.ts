/** A meeting in the Meeting Guide format, as returned by the Reachout API. Any field may be missing. */
export interface ReachoutMeeting {
  slug?: string;
  reachout_id?: number;
  name?: string;
  /** 0 = Sunday ... 6 = Saturday */
  day?: number;
  time?: string;
  end_time?: string;
  timezone?: string;
  types?: string[];
  notes?: string;
  attendance_option?: "in_person" | "hybrid" | "online";
  conference_url?: string | null;
  conference_url_notes?: string | null;
  conference_phone?: string | null;
  conference_phone_notes?: string | null;
  location?: string;
  location_notes?: string;
  address?: string;
  city?: string;
  state?: string;
  postal_code?: string;
  country?: string | null;
  latitude?: number;
  longitude?: number;
  approximate?: string;
  /** The page of the original list this meeting is shown on. */
  url?: string;
  fellowship?: string;
  /** The original list. */
  source?: string;
  /** Reachout's estimate of how secular-friendly it looks, 0-5 (5 = listed as secular). */
  secular_score?: number;
}
