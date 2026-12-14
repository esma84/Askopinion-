import { ResearchError } from "@/lib/openrouter";
import { research } from "@/lib/pipeline";
import type { ResearchInput, Stage } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

const STAGES: Stage[] = ["fikir", "on-tohum", "tohum"];

function keys() {
  return {
    openrouter: Boolean(process.env.OPENROUTER_API_KEY?.trim()),
    tavily: Boolean(process.env.TAVILY_API_KEY?.trim()),
  };
}

export function GET() {
  const status = keys();
  return Response.json({
    ready: status.openrouter && status.tavily,
    missing: [
      status.openrouter ? "" : "OPENROUTER_API_KEY",
      status.tavily ? "" : "TAVILY_API_KEY",
    ].filter(Boolean),
  });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "İstek okunamadı." }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return Response.json({ error: "Eksik alan." }, { status: 400 });
  }
  const record = body as Record<string, unknown>;
  const idea = typeof record.idea === "string" ? record.idea.trim() : "";
  const niche = typeof record.niche === "string" ? record.niche.trim() : "";
  const sector = typeof record.sector === "string" ? record.sector.trim() : "";
  const market = typeof record.market === "string" ? record.market.trim() : "";
  const stage = STAGES.includes(record.stage as Stage) ? (record.stage as Stage) : "fikir";

  if (idea.length < 12 || niche.length < 2 || sector.length < 2) {
    return Response.json(
      { error: "Fikir, niş ve sektör gerekli. Fikri bir cümleyle yazın." },
      { status: 400 },
    );
  }
  if (idea.length > 2000 || niche.length > 200 || sector.length > 200 || market.length > 200) {
    return Response.json({ error: "Metin çok uzun." }, { status: 400 });
  }

  const input: ResearchInput = { idea, niche, sector, market, stage };

  try {
    const report = await research(input);
    return Response.json(report);
  } catch (error) {
    const code = error instanceof ResearchError ? error.code : "";
    const message = error instanceof Error ? error.message : "Araştırma tamamlanamadı. Biraz sonra yeniden deneyin.";
    if (code === "quota") return Response.json({ error: message }, { status: 429 });
    if (code === "missing-key" || code === "empty") return Response.json({ error: message }, { status: 400 });
    if (code === "model") return Response.json({ error: message }, { status: 502 });
    return Response.json({ error: message }, { status: 500 });
  }
}
