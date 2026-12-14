import type { Competitor, InvestorHit, SourceDoc } from "../types";

type Round = {
  pageUrl?: string;
  date?: string;
  stage?: string;
  amountEur?: number | null;
  company?: {
    name?: string;
    country?: string;
    city?: string | null;
    pageUrl?: string;
    sectors?: string[];
  };
  investors?: string[];
  source?: { domain?: string; tier?: string };
  confidence?: string;
};

function eur(amount: number | null | undefined): string {
  if (amount == null) return "Tutar açıklanmadı";
  return new Intl.NumberFormat("tr-TR", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export async function fetchFunding(sector: string, country: string): Promise<{
  docs: SourceDoc[];
  competitors: Competitor[];
  investors: InvestorHit[];
  warning: string;
}> {
  const docs: SourceDoc[] = [];
  const competitors: Competitor[] = [];
  const investors: InvestorHit[] = [];
  if (!sector) {
    return {
      docs,
      competitors,
      investors,
      warning: "Sektör Tech.eu listesiyle eşleşmedi; Avrupa fon filtresi uygulanmadı.",
    };
  }

  const params = new URLSearchParams({ limit: "8", sector });
  if (country) params.set("country", country);
  const endpoint = `https://funding.tech.eu/api/v1/rounds?${params}`;

  let response: Response;
  try {
    response = await fetch(endpoint, { signal: AbortSignal.timeout(20000) });
  } catch {
    return { docs, competitors, investors, warning: "Tech.eu şu an yanıt vermedi." };
  }
  if (!response.ok) {
    return { docs, competitors, investors, warning: "Tech.eu fon turları alınamadı." };
  }

  const payload = (await response.json()) as { data?: Round[] };
  for (const round of payload.data ?? []) {
    const company = round.company?.name?.trim();
    const dealUrl = round.pageUrl?.trim();
    if (!company || !dealUrl) continue;
    const investorNames = (round.investors ?? []).map((name) => name.trim()).filter(Boolean);
    const text = [
      `Şirket: ${company}`,
      `Ülke: ${round.company?.country ?? ""}`,
      `Şehir: ${round.company?.city ?? ""}`,
      `Sektörler: ${(round.company?.sectors ?? []).join(", ")}`,
      `Aşama: ${round.stage ?? ""}`,
      `Tutar EUR: ${round.amountEur ?? "yok"}`,
      `Tarih: ${round.date ?? ""}`,
      `Yatırımcılar: ${investorNames.join(", ")}`,
      `Güven: ${round.confidence ?? ""}`,
      `Kaynak alanı: ${round.source?.domain ?? ""}`,
    ].join("\n");

    docs.push({
      url: dealUrl,
      title: `${company} fon turu`,
      text,
      provider: "techeu",
    });

    const companyUrl = round.company?.pageUrl || dealUrl;
    if (round.company?.pageUrl) {
      docs.push({
        url: round.company.pageUrl,
        title: company,
        text,
        provider: "techeu",
      });
    }

    competitors.push({
      name: company,
      whatTheyDo: `${round.company?.country ?? "Ülke yok"}, ${round.company?.city ?? "şehir yok"}. Sektör: ${(round.company?.sectors ?? []).join(", ") || sector}.`,
      sourceUrl: companyUrl,
      sourceTitle: company,
      provider: "Tech.eu Funding Explorer",
      basis: "sektor-eslesmesi",
    });

    const note = `Tech.eu güven: ${round.confidence ?? "bilinmiyor"}. Kaynak: ${round.source?.domain ?? "yok"}.`;
    for (const name of investorNames) {
      investors.push({
        name,
        company,
        round: round.stage || "Tur açıklanmadı",
        amount: eur(round.amountEur),
        date: round.date || "Tarih yok",
        country: round.company?.country || "",
        sourceUrl: dealUrl,
        sourceTitle: `${company} fon turu`,
        provider: "Tech.eu Funding Explorer",
        note,
      });
    }
  }

  return { docs, competitors, investors, warning: "" };
}
