import type { Competitor, InvestorHit, SourceDoc } from "../types";

type StartupHit = {
  slug?: string;
  name?: string;
  websiteUrl?: string | null;
  profile?: {
    headquartersLocation?: string | null;
    sourceDescriptions?: { value?: string }[];
  };
};

type FundingEvent = {
  roundLabel?: string | null;
  eventDate?: string | null;
  amount?: { original?: string; currency?: string } | null;
  sourceUrls?: string[];
  participants?: { name?: string }[];
  company?: { name?: string };
};

function orgUrl(slug: string): string {
  return `https://startupdb.com/organizations/${slug}`;
}

function money(amount?: { original?: string; currency?: string } | null): string {
  if (!amount?.original) return "Tutar açıklanmadı";
  const value = Number(amount.original);
  if (!Number.isFinite(value)) return `${amount.original} ${amount.currency ?? ""}`.trim();
  return `${new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 0 }).format(value)} ${amount.currency ?? ""}`.trim();
}

export async function fetchStartups(query: string): Promise<{
  docs: SourceDoc[];
  competitors: Competitor[];
  investors: InvestorHit[];
  warning: string;
}> {
  const docs: SourceDoc[] = [];
  const competitors: Competitor[] = [];
  const investors: InvestorHit[] = [];
  const q = query.trim();
  if (q.length < 2) return { docs, competitors, investors, warning: "" };

  const searchUrl = `https://startupdb.com/api/v1/startups?q=${encodeURIComponent(q)}&limit=5`;
  let response: Response;
  try {
    response = await fetch(searchUrl, { signal: AbortSignal.timeout(20000) });
  } catch {
    return { docs, competitors, investors, warning: "StartupDB şu an yanıt vermedi." };
  }
  if (!response.ok) {
    return { docs, competitors, investors, warning: "StartupDB araması alınamadı." };
  }

  const payload = (await response.json()) as { data?: StartupHit[] };
  const hits = (payload.data ?? []).filter((item) => item.slug && item.name).slice(0, 3);

  for (const hit of hits) {
    const slug = hit.slug as string;
    const name = hit.name as string;
    const description = hit.profile?.sourceDescriptions?.[0]?.value || "Açıklama yok";
    const hq = hit.profile?.headquartersLocation || "Konum yok";
    let detailText = `Şirket: ${name}\nKonum: ${hq}\nNe iş yapar: ${description}`;
    let events: FundingEvent[] = [];

    try {
      const detail = await fetch(`https://startupdb.com/api/v1/startups/${slug}`, {
        signal: AbortSignal.timeout(20000),
      });
      if (detail.ok) {
        const body = (await detail.json()) as { data?: { fundingHistory?: FundingEvent[] } };
        events = (body.data?.fundingHistory ?? []).slice(0, 2);
      }
    } catch {
      events = [];
    }

    const roundLines = events.map((event) => {
      const people = (event.participants ?? []).map((person) => person.name).filter(Boolean);
      return `${event.eventDate ?? ""} ${event.roundLabel ?? ""} ${people.join(", ")}`;
    });
    detailText += `\nTurlar: ${roundLines.join(" | ") || "yok"}`;

    const page = orgUrl(slug);
    docs.push({
      url: page,
      title: name,
      text: detailText.slice(0, 900),
      provider: "startupdb",
    });

    competitors.push({
      name,
      whatTheyDo: `${description} Konum: ${hq}.`,
      sourceUrl: page,
      sourceTitle: name,
      provider: "StartupDB",
      basis: "sektor-eslesmesi",
    });

    for (const event of events) {
      const people = (event.participants ?? []).map((person) => person.name?.trim()).filter(Boolean) as string[];
      const cited = (event.sourceUrls ?? []).find((url) => url.startsWith("http")) || page;
      const company = event.company?.name || name;
      const text = `${detailText}\nYatırımcılar: ${people.join(", ")}\nŞirket: ${company}`;
      if (cited !== page) {
        docs.push({
          url: cited,
          title: `${company} ${event.roundLabel ?? "tur"}`,
          text: text.slice(0, 900),
          provider: "startupdb",
        });
      }
      for (const investor of people) {
        investors.push({
          name: investor,
          company,
          round: event.roundLabel || "Tur açıklanmadı",
          amount: money(event.amount),
          date: event.eventDate || "Tarih yok",
          country: hq,
          sourceUrl: cited,
          sourceTitle: `${company} fon kaydı`,
          provider: "StartupDB",
          note: "StartupDB fon kaydı. Kaynak linki kayıtta varsa haber URL’sidir.",
        });
      }
    }
  }

  return { docs, competitors, investors, warning: "" };
}
