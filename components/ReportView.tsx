import type { Competitor, InvestorHit, ResearchReport } from "@/lib/types";

function confidenceClass(note: string): string {
  if (/güven:\s*high/i.test(note)) return "tone-strong";
  if (/güven:\s*low/i.test(note)) return "tone-mid";
  return "tone-dim";
}

function competitorKind(item: Competitor): "sector" | "text" | "name" {
  if (item.provider === "StartupDB") return "name";
  if (item.basis === "metinde-geciyor") return "text";
  return "sector";
}

function groupInvestors(investors: InvestorHit[]) {
  const groups = new Map<string, InvestorHit & { names: string[] }>();
  for (const item of investors) {
    const key = [item.company, item.round, item.amount, item.date, item.country, item.sourceUrl].join("|");
    const existing = groups.get(key);
    if (existing) {
      if (!existing.names.includes(item.name)) existing.names.push(item.name);
      continue;
    }
    groups.set(key, { ...item, names: [item.name] });
  }
  return [...groups.values()];
}

function sourceBucket(provider: string): "Tech.eu" | "StartupDB" | "Web" {
  const value = provider.toLowerCase();
  if (value.includes("tech")) return "Tech.eu";
  if (value.includes("startup")) return "StartupDB";
  return "Web";
}

function emptySectionCount(report: ResearchReport): number {
  const founderEmpty = report.founderNotes.experiments.length + report.founderNotes.unitEconomics.length + report.founderNotes.regulation.length === 0;
  return [
    report.assumptions.length === 0,
    report.competitors.length === 0,
    report.investors.length === 0,
    report.frameworks.length === 0,
    report.observedMoves.length === 0,
    report.approaches.length === 0,
    report.locations.length === 0,
    founderEmpty,
  ].filter(Boolean).length;
}

export function ReportView({ report }: { report: ResearchReport }) {
  const { input } = report;
  const rounds = groupInvestors(report.investors);
  const founderEmpty = report.founderNotes.experiments.length + report.founderNotes.unitEconomics.length + report.founderNotes.regulation.length === 0;
  const gapLines = [...report.gaps];
  if (report.approaches.length === 0 && !gapLines.some((item) => item.toLowerCase().includes("yaklaşım"))) {
    gapLines.push("Kaynağa bağlanan bir yaklaşım cümlesi çıkmadı.");
  }

  const buckets = new Map<string, { title: string; url: string }[]>();
  for (const name of ["Tech.eu", "StartupDB", "Web"]) buckets.set(name, []);
  const seen = new Set<string>();
  for (const item of report.sources) {
    if (seen.has(item.url)) continue;
    seen.add(item.url);
    buckets.get(sourceBucket(item.provider))?.push({ title: item.title, url: item.url });
  }

  return (
    <article className="report">
      <p className="meta"><a href="/">Yeni araştırma</a></p>
      <h1>{input.niche}</h1>
      <p className="lede">{input.idea}</p>
      <p className="meta">{input.sector}{input.market ? ` · ${input.market}` : ""} · {input.stage}</p>

      <div className="stats">
        <div className="stat"><strong>{report.competitors.length}</strong><span>Şirket</span></div>
        <div className="stat"><strong>{report.investors.length}</strong><span>Yatırımcı</span></div>
        <div className="stat"><strong>{seen.size}</strong><span>Kaynak</span></div>
        <div className="stat"><strong>{emptySectionCount(report)}</strong><span>Boş bölüm</span></div>
      </div>

      <div className="report-grid">
        <div className="evidence">
          <section className="section">
            <h2>Özet</h2>
            <p>{report.summary}</p>
            <p className="muted">Şirket ve yatırımcı listesi özetten bağımsızdır. Çelişirse liste geçerlidir.</p>
          </section>

          <section className="section">
            <h2>Varsayımlar</h2>
            {report.assumptions.length === 0 ? <p className="muted">Test edilecek varsayım üretilemedi.</p> : (
              <ul>{report.assumptions.map((item) => <li key={item}>{item}</li>)}</ul>
            )}
          </section>

          <section className="section">
            <h2>Rakip ve benzer şirketler</h2>
            {report.competitors.length === 0 ? <p className="muted">Bu kaynaklarda şirket çıkmadı.</p> : report.competitors.map((item) => {
              const kind = competitorKind(item);
              return (
                <div className="card" key={`${item.name}-${item.sourceUrl}`}>
                  <span className="tag">{kind === "name" ? "İsim eşleşmesi" : kind === "text" ? "Metinde geçiyor" : "Sektör eşleşmesi"}</span>
                  <h3>{item.name}</h3>
                  <p>{item.whatTheyDo}</p>
                  {kind === "sector" && <p className="muted">Aynı sektördeki fonlanmış şirket, doğrulanmış rakip değil.</p>}
                  {kind === "name" && <p className="muted">Arama kelimesi şirket adında geçti. Bu, sektör rakibi olduğu anlamına gelmez.</p>}
                  <p className="muted">{item.provider}</p>
                  <a href={item.sourceUrl}>{item.sourceTitle}</a>
                </div>
              );
            })}
          </section>

          {report.observedMoves.length > 0 && (
            <section className="section">
              <h2>Kaynakta görülen hamleler</h2>
              {report.observedMoves.map((item) => (
                <div className="card" key={item.text}>
                  <p>{item.text}</p>
                  <a href={item.sourceUrl}>{item.sourceTitle}</a>
                </div>
              ))}
            </section>
          )}

          {report.approaches.length > 0 && (
            <section className="section">
              <h2>Yaklaşımlar</h2>
              {report.approaches.map((item) => (
                <div className="card" key={`${item.competitor}-${item.approach}`}>
                  <h3>{item.competitor}</h3>
                  <p>{item.approach}</p>
                  <a href={item.sourceUrl}>{item.sourceTitle}</a>
                </div>
              ))}
            </section>
          )}

          <section className="section">
            <h2>Benzer turları fonlayanlar</h2>
            {rounds.length === 0 ? <p className="muted">Bu kaynaklarda yatırımcı çıkmadı.</p> : rounds.map((item) => (
              <div className="card" key={`${item.company}-${item.round}-${item.date}-${item.sourceUrl}`}>
                <h3>{item.company}</h3>
                <p>{item.round} · {item.amount} · {item.date}{item.country ? ` · ${item.country}` : ""}</p>
                <div className="names">
                  {item.names.map((name) => <span key={name}>{name}</span>)}
                </div>
                <p className={confidenceClass(item.note)}>{item.provider}. {item.note}</p>
                <a href={item.sourceUrl}>{item.sourceTitle}</a>
              </div>
            ))}
          </section>

          {report.locations.length > 0 && (
            <section className="section">
              <h2>Kuruluş ve faaliyet yerleri</h2>
              <p className="muted">Vergi veya şirket kuruluş adımı değildir. Yer adı, bağlanan kaynakta geçmek zorundadır.</p>
              {report.locations.map((item) => (
                <div className="card" key={`${item.place}-${item.role}`}>
                  <span className="tag">{item.role === "kurulus" ? "Kuruluş" : "Faaliyet"}</span>
                  <h3>{item.place}</h3>
                  <p>{item.why}</p>
                  <a href={item.sourceUrl}>{item.sourceTitle}</a>
                </div>
              ))}
            </section>
          )}

          <section className="section">
            <span className="tag">Kurucu çerçevesi</span>
            <h2>Strateji çerçeveleri</h2>
            <p className="muted">Bunlar genel yöntemlerdir. Bu nişte kanıtlandı iddiası taşımaz.</p>
            {report.frameworks.length === 0 ? <p className="muted">Çerçeve üretilemedi.</p> : report.frameworks.map((item) => (
              <div className="card" key={item.name}>
                <h3>{item.name}</h3>
                <p>{item.howItApplies}</p>
              </div>
            ))}
          </section>
        </div>

        <aside className="rail">
          <section className="section">
            <h2>Kurucuya kalan sorular</h2>
            {founderEmpty ? <p className="muted">Kurucu soruları üretilemedi.</p> : (
              <>
                <div className="card">
                  <h3>İlk deney</h3>
                  {report.founderNotes.experiments.length === 0 ? <p className="muted">Not yok.</p> : <ul>{report.founderNotes.experiments.map((item) => <li key={item}>{item}</li>)}</ul>}
                </div>
                <div className="card">
                  <h3>Birim ekonomi</h3>
                  {report.founderNotes.unitEconomics.length === 0 ? <p className="muted">Not yok.</p> : <ul>{report.founderNotes.unitEconomics.map((item) => <li key={item}>{item}</li>)}</ul>}
                </div>
                <div className="card">
                  <h3>Regülasyon uyarısı</h3>
                  {report.founderNotes.regulation.length === 0 ? <p className="muted">Not yok.</p> : <ul>{report.founderNotes.regulation.map((item) => <li key={item}>{item}</li>)}</ul>}
                </div>
              </>
            )}
          </section>
        </aside>
      </div>

      <section className="section">
        <h2>Boşluklar</h2>
        {gapLines.length === 0 ? <p className="muted">Bu raporda boş bölüm yok.</p> : (
          <ul>{gapLines.map((item) => <li key={item}>{item}</li>)}</ul>
        )}
      </section>

      <section className="section">
        <h2>Kaynaklar</h2>
        {[...buckets.entries()].filter(([, items]) => items.length > 0).map(([name, items]) => (
          <div key={name}>
            <h3>{name}</h3>
            <ul>
              {items.map((item) => (
                <li key={item.url}><a href={item.url}>{item.title}</a></li>
              ))}
            </ul>
          </div>
        ))}
      </section>
    </article>
  );
}
