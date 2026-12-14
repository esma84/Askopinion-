import { asList, clip, findDoc, nameInText } from "./guard";
import type {
  Approach,
  Competitor,
  LocationHit,
  SourceDoc,
  SourcedNote,
} from "./types";

function sourced<T extends { sourceUrl: string }>(
  item: T,
  docs: SourceDoc[],
  name?: string,
): { item: T; doc: SourceDoc } | null {
  const doc = findDoc(item.sourceUrl, docs);
  if (!doc) return null;
  if (name && !nameInText(name, doc.text)) return null;
  return { item, doc };
}

export function filterCompetitors(
  value: unknown,
  docs: SourceDoc[],
): Competitor[] {
  const out: Competitor[] = [];
  for (const row of asList(value)) {
    if (!row || typeof row !== "object") continue;
    const record = row as Record<string, unknown>;
    const name = clip(record.name, 120);
    const whatTheyDo = clip(record.whatTheyDo, 320);
    const sourceUrl = clip(record.sourceUrl, 500);
    const hit = sourced({ sourceUrl }, docs, name);
    if (!hit || !whatTheyDo) continue;
    out.push({
      name,
      whatTheyDo,
      sourceUrl: hit.doc.url,
      sourceTitle: hit.doc.title,
      provider: hit.doc.provider,
      basis: "metinde-geciyor",
    });
  }
  return dedupeByName(out);
}

export function filterMoves(value: unknown, docs: SourceDoc[]): SourcedNote[] {
  const out: SourcedNote[] = [];
  for (const row of asList(value)) {
    if (!row || typeof row !== "object") continue;
    const record = row as Record<string, unknown>;
    const text = clip(record.text, 360);
    const sourceUrl = clip(record.sourceUrl, 500);
    const anchor = clip(record.anchor, 120);
    const hit = sourced({ sourceUrl }, docs, anchor);
    if (!hit || !text || !nameInText(anchor, text)) continue;
    out.push({ text, sourceUrl: hit.doc.url, sourceTitle: hit.doc.title });
  }
  return out.slice(0, 8);
}

export function filterLocations(value: unknown, docs: SourceDoc[]): LocationHit[] {
  const out: LocationHit[] = [];
  for (const row of asList(value)) {
    if (!row || typeof row !== "object") continue;
    const record = row as Record<string, unknown>;
    const place = clip(record.place, 80);
    const why = clip(record.why, 320);
    const sourceUrl = clip(record.sourceUrl, 500);
    const role = record.role === "faaliyet" ? "faaliyet" : record.role === "kurulus" ? "kurulus" : "";
    const hit = sourced({ sourceUrl }, docs, place);
    if (!hit || !why || !role) continue;
    out.push({
      place,
      role,
      why,
      sourceUrl: hit.doc.url,
      sourceTitle: hit.doc.title,
    });
  }
  return out.slice(0, 8);
}

export function filterApproaches(
  value: unknown,
  docs: SourceDoc[],
  competitors: Competitor[],
): Approach[] {
  const names = new Map(
    competitors.map((item) => [item.name.trim().toLowerCase(), item.name]),
  );
  const out: Approach[] = [];
  for (const row of asList(value)) {
    if (!row || typeof row !== "object") continue;
    const record = row as Record<string, unknown>;
    const competitor = names.get(clip(record.competitor, 120).toLowerCase());
    const approach = clip(record.approach, 360);
    const sourceUrl = clip(record.sourceUrl, 500);
    if (!competitor || !approach) continue;
    const hit = sourced({ sourceUrl }, docs, competitor);
    if (!hit) continue;
    out.push({
      competitor,
      approach,
      sourceUrl: hit.doc.url,
      sourceTitle: hit.doc.title,
    });
  }
  return out.slice(0, 8);
}

function dedupeByName(items: Competitor[]): Competitor[] {
  const seen = new Set<string>();
  const out: Competitor[] = [];
  for (const item of items) {
    const key = item.name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(item);
  }
  return out.slice(0, 12);
}
