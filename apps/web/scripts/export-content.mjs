// Writes the site's static content as versioned JSON for the mobile app:
// dist/client/content/<version>.json (immutable) and dist/client/content/latest.json (pointer).
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  ACTIVITIES,
  ACTIVITY_CITIES,
  COPING_GUIDES,
  EMERGENCY_NUMBERS,
  EVENTS,
  HEALTH_TOPICS,
  OVERDOSE,
  PASSAGES,
  RESOURCES,
  THERAPIES,
} from "@swoli/resources";

export const SCHEMA_VERSION = 1;

export function buildContent() {
  const data = {
    activities: ACTIVITIES,
    events: EVENTS,
    activityCities: ACTIVITY_CITIES,
    resources: RESOURCES,
    copingGuides: COPING_GUIDES,
    therapies: THERAPIES,
    healthTopics: HEALTH_TOPICS,
    emergencyNumbers: EMERGENCY_NUMBERS,
    overdose: OVERDOSE,
    passages: PASSAGES,
  };
  const body = JSON.stringify(data);
  const version = createHash("sha256").update(body).digest("hex").slice(0, 16);
  return { schemaVersion: SCHEMA_VERSION, version, ...data };
}

const outDir = join(
  dirname(fileURLToPath(import.meta.url)),
  "../dist/client/content",
);

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const content = buildContent();
  const generatedAt = new Date().toISOString();
  mkdirSync(outDir, { recursive: true });
  writeFileSync(
    join(outDir, `${content.version}.json`),
    JSON.stringify(content),
  );
  writeFileSync(
    join(outDir, "latest.json"),
    JSON.stringify({
      schemaVersion: SCHEMA_VERSION,
      version: content.version,
      generatedAt,
      path: `/content/${content.version}.json`,
    }),
  );
  console.log(`content ${content.version}`);
}
