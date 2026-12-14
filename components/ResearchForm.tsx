"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import type { Stage } from "@/lib/types";

const stages: { id: Stage; label: string }[] = [
  { id: "fikir", label: "Fikir" },
  { id: "on-tohum", label: "Ön tohum" },
  { id: "tohum", label: "Tohum" },
];

const rules = [
  "Şirket listesi fon kaydından gelir.",
  "Strateji metni web kaynağına bağlıdır.",
];

function nicheIsBareAi(value: string): boolean {
  const trimmed = value.trim();
  if (trimmed.length < 2 || trimmed.length > 4) return false;
  return trimmed.toLowerCase().replace(/[^a-z]/g, "") === "ai";
}

export function ResearchForm() {
  const router = useRouter();
  const [missing, setMissing] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [idea, setIdea] = useState("");
  const [niche, setNiche] = useState("");
  const [sector, setSector] = useState("");
  const [market, setMarket] = useState("");
  const [stage, setStage] = useState<Stage>("fikir");

  const bareAi = nicheIsBareAi(niche);

  useEffect(() => {
    fetch("/api/research")
      .then((response) => response.json())
      .then((data: { missing?: string[] }) => setMissing(data.missing ?? []))
      .catch(() => setMissing([]));
  }, []);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setPending(true);
    try {
      const response = await fetch("/api/research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idea, niche, sector, market, stage }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(typeof data.error === "string" ? data.error : "Araştırma başarısız.");
        return;
      }
      sessionStorage.setItem("startupwin-report", JSON.stringify(data));
      router.push("/rapor");
    } catch {
      setError("Sunucuya ulaşılamadı.");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <section className="hero">
        <h1>Fikri yaz, bulunan şirket ve fon kayıtlarını gör.</h1>
        <ul className="rules">
          {rules.map((item) => <li key={item}>{item}</li>)}
        </ul>
      </section>
      <section className="panel">
        {missing.length > 0 && (
          <div className="notice">
            Şu anahtarlar .env.local içinde yok: {missing.join(", ")}. Örnek adlar .env.example dosyasında. İkisi de ücretsiz hesap; Tavily’de kullandıkça ödeyi açma.
          </div>
        )}
        {error && <div className="notice">{error}</div>}
        <form onSubmit={onSubmit}>
          <label>
            Girişim fikri
            <textarea value={idea} onChange={(event) => setIdea(event.target.value)} required minLength={12} placeholder="Kime, hangi sorunu, nasıl çözdüğünü yaz" />
          </label>
          <div className="grid">
            <label>
              Niş
              <input value={niche} onChange={(event) => setNiche(event.target.value)} required minLength={2} placeholder="Örn. sözleşme inceleme yazılımı" />
              <span className="hint">Yalnızca AI yazma; işin adını yaz, örnek: sözleşme inceleme yazılımı.</span>
            </label>
            <label>
              Sektör
              <input value={sector} onChange={(event) => setSector(event.target.value)} required minLength={2} placeholder="Örn. legaltech" />
              <span className="hint">Eşleşen alan adları: legaltech, fintech, edtech, healthtech, AI.</span>
            </label>
          </div>
          <div className="grid">
            <label>
              Hedef pazar
              <input value={market} onChange={(event) => setMarket(event.target.value)} placeholder="Örn. Türkiye" />
              <span className="hint">Tek ülke: Türkiye, ABD, Almanya.</span>
            </label>
            <label>
              Aşama
              <select value={stage} onChange={(event) => setStage(event.target.value as Stage)}>
                {stages.map((item) => (
                  <option key={item.id} value={item.id}>{item.label}</option>
                ))}
              </select>
            </label>
          </div>
          {bareAi && (
            <div className="notice">
              Niş yalnızca AI. Arama, adında bu harfler geçen şirketleri de getirir. Airbnb ve Airtable buna örnektir. Bu kayıtlar sektör rakibi sayılmaz.
            </div>
          )}
          <button className="primary" type="submit" disabled={pending}>
            {pending ? "Kayıtlar taranıyor. Bu işlem bir dakika sürebilir." : "Araştırmayı başlat"}
          </button>
        </form>
      </section>
    </>
  );
}
