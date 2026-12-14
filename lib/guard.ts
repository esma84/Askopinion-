import type { SourceDoc } from "./types";

export function normalizeUrl(raw: string): string | null {
  try {
    const url = new URL(raw.trim());
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    url.hash = "";
    for (const key of [...url.searchParams.keys()]) {
      if (key.toLowerCase().startsWith("utm_")) url.searchParams.delete(key);
    }
    const path = url.pathname.replace(/\/$/, "");
    const query = url.searchParams.toString();
    return `${url.origin}${path}${query ? `?${query}` : ""}`.toLowerCase();
  } catch {
    return null;
  }
}

export function findDoc(url: string, docs: SourceDoc[]): SourceDoc | undefined {
  const key = normalizeUrl(url);
  if (!key) return undefined;
  return docs.find((doc) => normalizeUrl(doc.url) === key);
}

export function nameInText(name: string, text: string): boolean {
  const cleaned = name.trim().toLowerCase();
  if (cleaned.length < 2) return false;
  return text.toLowerCase().includes(cleaned);
}

export function clip(value: unknown, max = 400): string {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim().slice(0, max);
}

export function asList(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}
