import { HEALTH_TOPICS, sanitizeHtml } from "@swoli/resources";
import type { ImportResult } from "../run.ts";
import { upsertHealthTopics, type HealthTopicRow } from "../store.ts";
import { fetchLatestTopics } from "./client.ts";
import { indexTopics, readTopic, type ParsedTopic } from "./parse.ts";

const LANGUAGES = [
  { code: "en", name: "English" },
  { code: "es", name: "Spanish" },
] as const;

const MEDLINEPLUS_HOST = /^https:\/\/medlineplus\.gov\//;

/**
 * Turns what was read from the file into rows to store, or says why a topic cannot be used. A topic is used
 * only if both languages are found, the Spanish one is the true twin of the English one, the address is on
 * medlineplus.gov and there is something left after cleaning. A topic that fails keeps its last good copy.
 */
export function buildRows(
  xml: string,
  date: string,
): { rows: HealthTopicRow[]; problems: string[] } {
  const index = indexTopics(xml);
  const rows: HealthTopicRow[] = [];
  const problems: string[] = [];

  for (const spec of HEALTH_TOPICS) {
    const found: Record<string, ParsedTopic | null> = {
      en: readTopic(xml, index, spec.ids.en),
      es: readTopic(xml, index, spec.ids.es),
    };
    const en = found["en"];
    const es = found["es"];
    if (!en || !es) {
      problems.push(`${spec.slug}: not in the file`);
      continue;
    }
    if (en.language !== "English" || es.language !== "Spanish") {
      problems.push(`${spec.slug}: wrong language`);
      continue;
    }
    if (en.mappedId !== spec.ids.es) {
      problems.push(`${spec.slug}: the Spanish twin is now ${en.mappedId}`);
      continue;
    }

    const pair: HealthTopicRow[] = [];
    for (const { code } of LANGUAGES) {
      const topic = found[code]!;
      const summaryHtml = sanitizeHtml(topic.summaryHtml);
      if (!topic.title || !summaryHtml || !MEDLINEPLUS_HOST.test(topic.url)) {
        problems.push(`${spec.slug} (${code}): incomplete`);
        break;
      }
      pair.push({
        slug: spec.slug,
        language: code,
        medlineId: topic.id,
        title: topic.title,
        alsoCalled: topic.alsoCalled,
        summaryHtml,
        sourceUrl: topic.url,
        sourceDate: date,
      });
    }
    if (pair.length === LANGUAGES.length) rows.push(...pair);
  }
  return { rows, problems };
}

/** Refreshes the health topics from MedlinePlus. It adds and updates; it never deletes. */
export async function importMedlinePlus(): Promise<ImportResult> {
  const { xml, date } = await fetchLatestTopics();
  const { rows, problems } = buildRows(xml, date);
  if (problems.length)
    console.error("MedlinePlus topics skipped", problems.join("; "));

  const result: ImportResult = {
    source: "MedlinePlus",
    fetched: HEALTH_TOPICS.length * LANGUAGES.length,
    stored: rows.length,
  };
  // Nothing usable means the file changed shape; keep what we have and say so.
  if (rows.length === 0) {
    result.error = `No MedlinePlus topic could be used (${problems.slice(0, 3).join("; ")})`;
    return result;
  }
  await upsertHealthTopics(rows);
  if (problems.length)
    result.error = `${problems.length} topic(s) skipped: ${problems.slice(0, 5).join("; ")}`;
  return result;
}
