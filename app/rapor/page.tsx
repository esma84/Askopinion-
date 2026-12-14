"use client";

import { useEffect, useState } from "react";
import { ReportView } from "@/components/ReportView";
import type { ResearchReport } from "@/lib/types";

export default function ReportPage() {
  const [report, setReport] = useState<ResearchReport | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const raw = sessionStorage.getItem("startupwin-report");
    if (raw) {
      try {
        setReport(JSON.parse(raw) as ResearchReport);
      } catch {
        setReport(null);
      }
    }
    setReady(true);
  }, []);

  if (!ready) return <p className="lede">Rapor açılıyor…</p>;
  if (!report) {
    return (
      <section className="hero">
        <h1>Rapor yok.</h1>
        <p className="lede">Bu oturumda kayıtlı bir araştırma yok.</p>
        <a href="/">Forma dön</a>
      </section>
    );
  }
  return <ReportView report={report} />;
}
