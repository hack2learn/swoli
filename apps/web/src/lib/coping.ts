import { copingGuidesFor, therapiesFor } from "@swoli/resources";
import type { AddictionSlug } from "@swoli/db";

/** Guides nobody has reviewed yet are shown on staging and on a developer's machine, never to the public. */
export function showDrafts(hostname: string): boolean {
  return hostname === "localhost" || hostname.startsWith("staging.");
}

export function copingCount(
  topic: AddictionSlug | null,
  includeDrafts: boolean,
): number {
  return (
    copingGuidesFor(topic, includeDrafts).length + therapiesFor(topic).length
  );
}
