import { createHash } from "crypto";
import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";
import type { ResearchInput, ResearchReport } from "./types";

function fileFor(input: ResearchInput): string {
  const norm = JSON.stringify({
    v: 9,
    idea: input.idea.trim().toLowerCase(),
    niche: input.niche.trim().toLowerCase(),
    sector: input.sector.trim().toLowerCase(),
    market: input.market.trim().toLowerCase(),
    stage: input.stage,
  });
  const hash = createHash("sha256").update(norm).digest("hex");
  return path.join(process.cwd(), "data", "cache", `${hash}.json`);
}

export async function readCache(
  input: ResearchInput,
): Promise<ResearchReport | null> {
  try {
    const raw = await readFile(fileFor(input), "utf8");
    const report = JSON.parse(raw) as ResearchReport;
    return { ...report, cached: true };
  } catch {
    return null;
  }
}

export async function writeCache(report: ResearchReport): Promise<void> {
  const file = fileFor(report.input);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, JSON.stringify({ ...report, cached: false }), "utf8");
}
