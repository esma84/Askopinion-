export const TECH_EU_SECTORS = [
  "AI",
  "Healthtech",
  "Cloud",
  "Fintech",
  "Software",
  "Transportation",
  "Robotics",
  "Space",
  "Energy",
  "Deeptech",
  "Cleantech",
  "Defence",
  "Cybersecurity",
  "Semiconductors",
  "Media",
  "Legaltech",
  "Travel",
  "Foodtech",
  "E-commerce",
  "Marketing",
  "Hardware",
  "Proptech",
  "Agritech",
  "HRtech",
  "Telecom",
  "Edtech",
  "Consumer",
  "Sports",
  "Gaming",
  "Wellness & Beauty",
  "Fashion",
] as const;

const HINTS: [RegExp, (typeof TECH_EU_SECTORS)[number]][] = [
  [/yapay zeka|\bai\b|machine learning|makine öğren/i, "AI"],
  [/fintech|finans|ödeme|banka/i, "Fintech"],
  [/sağlık|health|biyotek/i, "Healthtech"],
  [/eğitim|edtech|öğren/i, "Edtech"],
  [/siber|cyber|güvenlik/i, "Cybersecurity"],
  [/oyun|gaming/i, "Gaming"],
  [/tarım|agri/i, "Agritech"],
  [/enerji|energy/i, "Energy"],
  [/iklim|clean|çevre/i, "Cleantech"],
  [/lojistik|ulaşım|transport|mobilite/i, "Transportation"],
  [/e-?ticaret|commerce|perakende/i, "E-commerce"],
  [/insan kaynak|hrtech|\bik\b/i, "HRtech"],
  [/emlak|proptech|gayrimenkul/i, "Proptech"],
  [/savunma|defence|defense/i, "Defence"],
  [/yazılım|software|saas/i, "Software"],
  [/gıda|food/i, "Foodtech"],
  [/hukuk|legal/i, "Legaltech"],
  [/pazarlama|marketing/i, "Marketing"],
  [/robot/i, "Robotics"],
  [/uzay|space/i, "Space"],
];

export function matchSector(raw: string): string {
  const text = raw.trim();
  const exact = TECH_EU_SECTORS.find(
    (sector) => sector.toLowerCase() === text.toLowerCase(),
  );
  if (exact) return exact;
  const contained = TECH_EU_SECTORS.find((sector) =>
    text.toLowerCase().includes(sector.toLowerCase()),
  );
  if (contained) return contained;
  for (const [pattern, sector] of HINTS) {
    if (pattern.test(text)) return sector;
  }
  return "";
}

const COUNTRIES: [RegExp, string][] = [
  [/türkiye|turkey|turkiye/i, "Turkey"],
  [/almanya|germany/i, "Germany"],
  [/ingiltere|birleşik krallık|\buk\b|united kingdom/i, "UK"],
  [/fransa|france/i, "France"],
  [/hollanda|netherlands/i, "Netherlands"],
  [/ispanya|spain/i, "Spain"],
  [/isveç|sweden/i, "Sweden"],
  [/israil|israel/i, "Israel"],
  [/italya|italy/i, "Italy"],
  [/polonya|poland/i, "Poland"],
  [/irlanda|ireland/i, "Ireland"],
  [/abd|amerika|united states|\busa\b/i, "United States"],
];

export function matchCountry(raw: string): string {
  const text = raw.trim();
  if (!text) return "";
  for (const [pattern, country] of COUNTRIES) {
    if (pattern.test(text)) return country;
  }
  return "";
}
