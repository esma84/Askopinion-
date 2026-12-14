export type Stage = "fikir" | "on-tohum" | "tohum";

export type ResearchInput = {
  idea: string;
  niche: string;
  sector: string;
  market: string;
  stage: Stage;
};

export type SourceDoc = {
  url: string;
  title: string;
  text: string;
  provider: "tavily" | "techeu" | "startupdb" | "wikipedia";
};

export type Competitor = {
  name: string;
  whatTheyDo: string;
  sourceUrl: string;
  sourceTitle: string;
  provider: string;
  basis: "sektor-eslesmesi" | "metinde-geciyor";
};

export type InvestorHit = {
  name: string;
  company: string;
  round: string;
  amount: string;
  date: string;
  country: string;
  sourceUrl: string;
  sourceTitle: string;
  provider: string;
  note: string;
};

export type SourcedNote = {
  text: string;
  sourceUrl: string;
  sourceTitle: string;
};

export type LocationHit = {
  place: string;
  role: "kurulus" | "faaliyet";
  why: string;
  sourceUrl: string;
  sourceTitle: string;
};

export type Framework = {
  name: string;
  howItApplies: string;
};

export type Approach = {
  competitor: string;
  approach: string;
  sourceUrl: string;
  sourceTitle: string;
};

export type ResearchReport = {
  input: ResearchInput;
  summary: string;
  assumptions: string[];
  frameworks: Framework[];
  observedMoves: SourcedNote[];
  competitors: Competitor[];
  approaches: Approach[];
  investors: InvestorHit[];
  locations: LocationHit[];
  founderNotes: {
    experiments: string[];
    unitEconomics: string[];
    regulation: string[];
  };
  gaps: string[];
  sources: { title: string; url: string; provider: string }[];
  cached: boolean;
  model: string;
};
