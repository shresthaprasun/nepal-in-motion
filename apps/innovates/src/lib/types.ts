export type InnovationDomain =
  | "climate-telemetry"
  | "civic-tech"
  | "nepali-nlp"
  | "agri-iot"
  | "open-hardware"
  | "disaster-resilience";

export type NepalProvince =
  | "Koshi"
  | "Madhesh"
  | "Bagmati"
  | "Gandaki"
  | "Lumbini"
  | "Karnali"
  | "Sudurpashchim";

export type LabType =
  | "Climate Field Lab"
  | "Civic Tech Guild"
  | "University Research Group"
  | "Open Hardware Makerspace"
  | "Rural Telemetry Collective";

export type ProjectMaturity =
  | "Prototype"
  | "Field Pilot"
  | "Production Open-Source";

export interface LocalizedLabel {
  en: string;
  ne: string;
}

export interface ResearchLab {
  id: string;
  name: LocalizedLabel;
  type: LabType;
  province: NepalProvince;
  district: string;
  foundedYear: number;
  contributors: number;
  openSourceLicense: string;
  focusTags: string[];
  mission: LocalizedLabel;
}

export interface InnovationProject {
  id: string;
  labId: string;
  title: LocalizedLabel;
  domain: InnovationDomain;
  maturity: ProjectMaturity;
  province: NepalProvince;
  district: string;
  license: string;
  openForContributors: boolean;
  activePilots: number;
  techStack: string[];
  summary: LocalizedLabel;
  fieldNotes: string;
  accentColor: string;
}

export interface ProjectsFilter {
  query?: string;
  domain?: InnovationDomain | "all";
  province?: NepalProvince | "all";
  openContributorsOnly?: boolean;
}

export function filterProjects(
  projects: InnovationProject[],
  labsById: Map<string, ResearchLab>,
  filter: ProjectsFilter
): InnovationProject[] {
  const q = filter.query?.trim().toLowerCase() ?? "";
  return projects.filter((item) => {
    if (filter.domain && filter.domain !== "all" && item.domain !== filter.domain) {
      return false;
    }
    if (filter.province && filter.province !== "all" && item.province !== filter.province) {
      return false;
    }
    if (filter.openContributorsOnly && !item.openForContributors) {
      return false;
    }
    if (!q) return true;
    const lab = labsById.get(item.labId);
    const haystack = [
      item.title.en,
      item.title.ne,
      item.district,
      item.province,
      item.maturity,
      item.license,
      item.summary.en,
      item.fieldNotes,
      ...item.techStack,
      lab?.name.en ?? "",
      lab?.name.ne ?? ""
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });
}

export function filterLabs(
  labs: ResearchLab[],
  query: string,
  province: NepalProvince | "all"
): ResearchLab[] {
  const q = query.trim().toLowerCase();
  return labs.filter((lab) => {
    if (province !== "all" && lab.province !== province) return false;
    if (!q) return true;
    const haystack = [
      lab.name.en,
      lab.name.ne,
      lab.type,
      lab.district,
      lab.province,
      lab.mission.en,
      ...lab.focusTags
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });
}

export const DOMAIN_LABELS: Record<InnovationDomain, LocalizedLabel> = {
  "climate-telemetry": { en: "Climate & Glacier Telemetry", ne: "जलवायु र हिमनदी सेन्सर" },
  "civic-tech": { en: "Open Civic Tech", ne: "खुला सिभिक टेक" },
  "nepali-nlp": { en: "Nepali NLP & Speech", ne: "नेपाली भाषा र एआई" },
  "agri-iot": { en: "Agri-IoT & Cold-Chain", ne: "कृषि आईओटी" },
  "open-hardware": { en: "Open Hardware & Solar", ne: "खुला हार्डवेयर र सौर्य" },
  "disaster-resilience": { en: "Early Warning & Resilience", ne: "विपद् पूर्वसूचना" }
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
