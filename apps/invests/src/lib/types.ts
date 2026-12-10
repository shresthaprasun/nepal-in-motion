export type VentureSector =
  | "agritech"
  | "clean-energy"
  | "fintech"
  | "tourism-infra"
  | "manufacturing"
  | "healthtech";

export type NepalProvince =
  | "Koshi"
  | "Madhesh"
  | "Bagmati"
  | "Gandaki"
  | "Lumbini"
  | "Karnali"
  | "Sudurpashchim";

export type SyndicateType =
  | "Diaspora Angel Syndicate"
  | "Local Impact Fund"
  | "SME Growth Collective"
  | "Climate Venture Studio"
  | "Cooperative Credit Pool";

export type FundingStage =
  | "Pre-Seed"
  | "Seed"
  | "Growth SME"
  | "Revenue-Based";

export interface LocalizedLabel {
  en: string;
  ne: string;
}

export interface SyndicateEntity {
  id: string;
  name: LocalizedLabel;
  type: SyndicateType;
  province: NepalProvince;
  district: string;
  foundedYear: number;
  portfolioCount: number;
  diasporaFriendly: boolean;
  focusAreas: string[];
  thesis: LocalizedLabel;
}

export interface VentureDeal {
  id: string;
  syndicateId: string;
  title: LocalizedLabel;
  sector: VentureSector;
  stage: FundingStage;
  province: NepalProvince;
  district: string;
  targetUsd: number;
  committedUsd: number;
  minTicketUsd: number;
  diasporaEligible: boolean;
  vettedKyc: boolean;
  impactMetrics: string[];
  summary: LocalizedLabel;
  useOfFunds: string;
  accentColor: string;
}

export interface VenturesFilter {
  query?: string;
  sector?: VentureSector | "all";
  province?: NepalProvince | "all";
  diasporaOnly?: boolean;
}

export function filterVentures(
  ventures: VentureDeal[],
  syndicatesById: Map<string, SyndicateEntity>,
  filter: VenturesFilter
): VentureDeal[] {
  const q = filter.query?.trim().toLowerCase() ?? "";
  return ventures.filter((item) => {
    if (filter.sector && filter.sector !== "all" && item.sector !== filter.sector) {
      return false;
    }
    if (filter.province && filter.province !== "all" && item.province !== filter.province) {
      return false;
    }
    if (filter.diasporaOnly && !item.diasporaEligible) {
      return false;
    }
    if (!q) return true;
    const syndicate = syndicatesById.get(item.syndicateId);
    const haystack = [
      item.title.en,
      item.title.ne,
      item.district,
      item.province,
      item.stage,
      item.summary.en,
      item.useOfFunds,
      ...item.impactMetrics,
      syndicate?.name.en ?? "",
      syndicate?.name.ne ?? ""
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });
}

export function filterSyndicates(
  syndicates: SyndicateEntity[],
  query: string,
  province: NepalProvince | "all"
): SyndicateEntity[] {
  const q = query.trim().toLowerCase();
  return syndicates.filter((syn) => {
    if (province !== "all" && syn.province !== province) return false;
    if (!q) return true;
    const haystack = [
      syn.name.en,
      syn.name.ne,
      syn.type,
      syn.district,
      syn.province,
      syn.thesis.en,
      ...syn.focusAreas
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });
}

export const SECTOR_LABELS: Record<VentureSector, LocalizedLabel> = {
  agritech: { en: "AgriTech & Cold-Chain", ne: "कृषि प्रविधि र कोल्ड-चेन" },
  "clean-energy": { en: "Clean Energy & Hydro", ne: "स्वच्छ ऊर्जा र जलविद्युत" },
  fintech: { en: "FinTech & Remittance", ne: "फिनटेक र रेमिट्यान्स" },
  "tourism-infra": { en: "Sustainable Tourism", ne: "दिगो पर्यटन पूर्वाधार" },
  manufacturing: { en: "Export Manufacturing", ne: "निर्यातमूलक उत्पादन" },
  healthtech: { en: "HealthTech & Diagnostics", ne: "स्वास्थ्य प्रविधि" }
};

export const NEPAL_PROVINCES: NepalProvince[] = [
  "Koshi",
  "Madhesh",
  "Bagmati",
  "Gandaki",
  "Lumbini",
  "Karnali",
  "Sudurpashchim"
];
