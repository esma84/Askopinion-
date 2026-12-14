import { readCache, writeCache } from "./cache";
import { filterApproaches, filterLocations, filterMoves } from "./filter";
import { asList, clip, normalizeUrl } from "./guard";
import { parseModelJson } from "./json";
import { complete, completeJson, ResearchError } from "./openrouter";
import { fetchStartups } from "./retrieve/startupdb";
import { searchWeb } from "./retrieve/tavily";
import { fetchFunding } from "./retrieve/techeu";
import { fetchWikipedia } from "./retrieve/wikipedia";
import { matchCountry, matchSector } from "./sectors";
import type {
  Competitor,
  InvestorHit,
  ResearchInput,
  ResearchReport,
  SourceDoc,
} from "./types";

type Plan = {
  tavilyQueries: string[];
  wikiQuery: string;
  startupQuery: string;
  techEuSector: string;
  techEuCountry: string;
};

function fallbackPlan(input: ResearchInput): Plan {
  const topic = `${input.niche} ${input.sector}`.trim();
  return {
    tavilyQueries: [
      `${topic} startups competitors`,
      `${topic} company strategy pricing`,
      `${input.sector} startup incorporation location ${input.market}`.trim(),
      `${topic} venture capital funding`,
    ],
    wikiQuery: input.sector,
    startupQuery: input.niche || input.sector,
    techEuSector: matchSector(`${input.sector} ${input.niche}`),
    techEuCountry: matchCountry(input.market),
  };
}

function dedupeDocs(docs: SourceDoc[]): SourceDoc[] {
  const seen = new Set<string>();
  const out: SourceDoc[] = [];
  for (const doc of docs) {
    const key = normalizeUrl(doc.url);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(doc);
  }
  return out.slice(0, 18);
}

function dedupeCompetitors(items: Competitor[]): Competitor[] {
  const seen = new Set<string>();
  const out: Competitor[] = [];
  for (const item of items) {
    const key = item.name.trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(item);
  }
  return out.slice(0, 12);
}

function dedupeInvestors(items: InvestorHit[]): InvestorHit[] {
  const seen = new Set<string>();
  const out: InvestorHit[] = [];
  for (const item of items) {
    const key = `${item.name}|${item.company}|${item.round}`.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(item);
  }
  return out.slice(0, 15);
}

function webDocs(docs: SourceDoc[]): SourceDoc[] {
  return docs.filter((doc) => doc.provider === "tavily" || doc.provider === "wikipedia");
}

function sourceBlock(docs: SourceDoc[]): string {
  let used = 0;
  const parts: string[] = [];
  for (const [index, doc] of docs.entries()) {
    const chunk = `[${index + 1}] ${doc.title}\nURL: ${doc.url}\n${doc.text.slice(0, 220)}`;
    if (used + chunk.length > 900) break;
    parts.push(chunk);
    used += chunk.length;
  }
  return parts.join("\n\n");
}

function unwrapModel(data: unknown): Record<string, unknown> {
  if (!data || typeof data !== "object") return {};
  const record = data as Record<string, unknown>;
  const shape = record.shape;
  if (!shape || typeof shape !== "object") return record;
  return { ...record, ...(shape as Record<string, unknown>) };
}

function strings(value: unknown, max: number): string[] {
  return asList(value)
    .map((item) => clip(item, 280))
    .filter(Boolean)
    .slice(0, max);
}

export async function research(input: ResearchInput): Promise<ResearchReport> {
  const missing = [
    process.env.OPENROUTER_API_KEY?.trim() ? "" : "OPENROUTER_API_KEY",
    process.env.TAVILY_API_KEY?.trim() ? "" : "TAVILY_API_KEY",
  ].filter(Boolean);
  if (missing.length) {
    throw new ResearchError(
      "missing-key",
      `${missing.join(" ve ")} yok. İkisini de .env.local içine yazın. Tavily’de kullandıkça öde kapalı kalsın.`,
    );
  }

  const cached = await readCache(input);
  if (cached) return cached;

  const plan = fallbackPlan(input);
  let model = "";

  const [web, funding, startups, wiki] = await Promise.all([
    searchWeb(plan.tavilyQueries),
    fetchFunding(plan.techEuSector, plan.techEuCountry),
    fetchStartups(plan.startupQuery),
    fetchWikipedia(plan.wikiQuery),
  ]);

  const docs = dedupeDocs([
    ...funding.docs,
    ...startups.docs,
    ...web.docs,
    ...wiki,
  ]);
  const apiCompetitors = dedupeCompetitors([
    ...funding.competitors,
    ...startups.competitors,
  ]);
  const investors = dedupeInvestors([
    ...funding.investors,
    ...startups.investors,
  ]);

  const webSources = sourceBlock(webDocs(docs));
  if (!docs.length && !apiCompetitors.length && !investors.length) {
    throw new ResearchError(
      "empty",
      "Bu girdi için kaynak bulunamadı. Nişi veya sektörü daha somut yazıp yeniden deneyin.",
    );
  }

  const competitors = dedupeCompetitors(apiCompetitors);
  const allowedCompetitors = competitors.map((item) => item.name).slice(0, 8);
  let story: Record<string, unknown> = {};
  try {
    const narrative = await complete(
      "Türkçe JSON yaz. JSON dışında metin yazma. Yeni şirket, yatırımcı veya sayı uydurma. summary: 4-6 cümle. Yalnızca allowedCompetitors adlarını kullan. assumptions: bu fikir için test edilecek 4 varsayım. İddia değil, kontrol sorusu. frameworks: 3 genel kurucu çerçevesi. Her birinde name ve howItApplies. Bu pazarda kanıtlandı deme. founderNotes.experiments, unitEconomics, regulation: her biri 2 kısa soru veya uyarı. Hukuk veya yatırım tavsiyesi verme.",
      JSON.stringify({ input, allowedCompetitors }),
    );
    model = narrative.model;
    try {
      story = unwrapModel(parseModelJson(narrative.text));
    } catch {
      throw new ResearchError("model", "Model JSON döndürmedi. Yeniden deneyin.");
    }
  } catch (error) {
    if (!(error instanceof ResearchError) || error.code !== "model") throw error;
  }

  let extractedRecord: Record<string, unknown> = {};
  try {
    const extracted = await completeJson(
      "Yalnızca kaynak metninde açıkça yazan hamle ve yer adını çıkar. moves.text içinde anchor şirket adı geçmeli. anchor o kaynağın metninde de geçmeli. locations.place o kaynağın metninde geçmeli. role yalnızca kurulus veya faaliyet. sourceUrl'yi birebir kopyala. Emin değilsen diziyi boş bırak. Şirket uydurma.",
      JSON.stringify({ input, sources: webSources }),
    );
    model = extracted.model;
    extractedRecord = unwrapModel(extracted.data);
  } catch (error) {
    if (!(error instanceof ResearchError) || (error.code !== "model" && error.code !== "quota")) throw error;
  }

  const observedMoves = filterMoves(extractedRecord.moves, docs);
  const locations = filterLocations(extractedRecord.locations, docs);
  try {
    const sourced = await completeJson(
      "Türkçe JSON yaz. approaches yalnızca allowedCompetitors içinden. Kaynakta yaklaşım yoksa o şirketi atla. sourceUrl'yi listeden birebir kopyala. Yeni şirket uydurma.",
      JSON.stringify({
        allowedCompetitors,
        sources: webSources,
      }),
    );
    const approaches = unwrapModel(sourced.data).approaches;
    if (approaches) story = { ...story, approaches };
  } catch (error) {
    if (!(error instanceof ResearchError) || (error.code !== "model" && error.code !== "quota")) throw error;
  }
  const notes =
    story.founderNotes && typeof story.founderNotes === "object"
      ? (story.founderNotes as Record<string, unknown>)
      : {};
  const frameworks = asList(story.frameworks)
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const row = item as Record<string, unknown>;
      const name = clip(row.name, 80);
      const howItApplies = clip(row.howItApplies, 280);
      if (!name || !howItApplies) return null;
      return { name, howItApplies };
    })
    .filter((item): item is { name: string; howItApplies: string } => Boolean(item))
    .slice(0, 5);

  const founderNotes = {
    experiments: strings(notes.experiments, 4),
    unitEconomics: strings(notes.unitEconomics, 4),
    regulation: strings(notes.regulation, 4),
  };
  const gaps = [
    web.warning,
    funding.warning,
    startups.warning,
    competitors.length ? "" : "Bu kaynaklarda rakip veya benzer şirket çıkmadı.",
    investors.length ? "" : "Bu kaynaklarda fonlayan yatırımcı çıkmadı.",
    locations.length ? "" : "Bu kaynaklarda kuruluş veya faaliyet lokasyonu çıkmadı.",
    observedMoves.length ? "" : "Kaynak metinlerinde şirkete bağlanan bir hamle cümlesi çıkmadı.",
    frameworks.length ? "" : "Genel strateji çerçevesi üretilemedi.",
    founderNotes.experiments.length || founderNotes.unitEconomics.length || founderNotes.regulation.length
      ? ""
      : "Kurucu soruları üretilemedi.",
  ].filter(Boolean);

  const report: ResearchReport = {
    input,
    summary:
      clip(story.summary, 900) ||
      `Kaynaklarda ${competitors.length} şirket ve ${investors.length} yatırımcı kaydı var. İsimler bulunan kayıtlardan geldi.`,
    assumptions: strings(story.assumptions, 6),
    frameworks,
    observedMoves,
    competitors,
    approaches: filterApproaches(story.approaches, docs, competitors),
    investors,
    locations,
    founderNotes,
    gaps,
    sources: docs.map((doc) => ({
      title: doc.title,
      url: doc.url,
      provider: doc.provider,
    })),
    cached: false,
    model,
  };

  await writeCache(report);
  return report;
}
