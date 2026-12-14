import type { SourceDoc } from "../types";

type SearchHit = { title?: string };

export async function fetchWikipedia(query: string): Promise<SourceDoc[]> {
  const q = query.trim();
  if (q.length < 2) return [];

  try {
    const search = await fetch(
      `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(q)}&utf8=1&format=json&srlimit=1&origin=*`,
      { signal: AbortSignal.timeout(15000) },
    );
    if (!search.ok) return [];
    const found = (await search.json()) as { query?: { search?: SearchHit[] } };
    const title = found.query?.search?.[0]?.title;
    if (!title) return [];

    const summary = await fetch(
      `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`,
      { signal: AbortSignal.timeout(15000) },
    );
    if (!summary.ok) return [];
    const page = (await summary.json()) as {
      title?: string;
      extract?: string;
      content_urls?: { desktop?: { page?: string } };
    };
    const url = page.content_urls?.desktop?.page;
    if (!url || !page.extract) return [];
    return [
      {
        url,
        title: page.title || title,
        text: page.extract.slice(0, 900),
        provider: "wikipedia",
      },
    ];
  } catch {
    return [];
  }
}
