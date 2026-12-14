import type { SourceDoc } from "../types";
import { ResearchError } from "../openrouter";

type TavilyResult = {
  title?: string;
  url?: string;
  content?: string;
};

export async function searchWeb(queries: string[]): Promise<{ docs: SourceDoc[]; warning: string }> {
  const key = process.env.TAVILY_API_KEY?.trim();
  if (!key) {
    throw new ResearchError(
      "missing-key",
      "TAVILY_API_KEY yok. Ücretsiz Researcher anahtarını .env.local dosyasına ekleyin. Kullandıkça öde kapalı kalsın.",
    );
  }

  const docs: SourceDoc[] = [];
  let warning = "";

  for (const query of queries.slice(0, 6)) {
    let response: Response;
    try {
      response = await fetch("https://api.tavily.com/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          api_key: key,
          query,
          search_depth: "basic",
          topic: "general",
          max_results: 5,
          include_answer: false,
        }),
        signal: AbortSignal.timeout(20000),
      });
    } catch {
      warning = "Web aramasının bir kısmı zaman aşımına uğradı.";
      continue;
    }

    if (response.status === 401 || response.status === 403) {
      throw new ResearchError("missing-key", "Tavily anahtarı geçersiz.");
    }
    if (response.status === 429 || response.status === 432 || response.status === 433) {
      warning = "Tavily ücretsiz kredisi bu ay dolmuş olabilir. Web sonuçları eksik.";
      break;
    }
    if (!response.ok) {
      warning = "Web araması eksik döndü.";
      continue;
    }

    const payload = (await response.json()) as { results?: TavilyResult[] };
    for (const result of payload.results ?? []) {
      if (!result.url || !result.content) continue;
      docs.push({
        url: result.url,
        title: result.title?.slice(0, 180) || result.url,
        text: result.content.replace(/\s+/g, " ").trim().slice(0, 700),
        provider: "tavily",
      });
    }
  }

  return { docs, warning };
}
