export type CompetitionCategory =
  | "trail-running"
  | "hackathon"
  | "esports"
  | "robotics"
  | "cycling"
  | "cultural-sports";

export type NepalProvince =
  | "Koshi"
  | "Madhesh"
  | "Bagmati"
  | "Gandaki"
  | "Lumbini"
  | "Karnali"
  | "Sudurpashchim";

export type OrganizerType =
  | "Athletics Federation"
  | "Tech Guild"
  | "Esports League"
  | "Mountain Club"
  | "University Society";

export type CompetitionStatus = "open" | "upcoming" | "live-leaderboard";

export type CompetitionFormat = "Solo" | "Team" | "Solo & Team";

export interface LocalizedLabel {
  en: string;
  ne: string;
}

export interface OrganizerEntity {
  id: string;
  name: LocalizedLabel;
  type: OrganizerType;
  province: NepalProvince;
  district: string;
  foundedYear: number;
  eventsHosted: number;
  verifiedTiming: boolean;
  certifications: string[];
  story: LocalizedLabel;
}

export interface Competition {
  id: string;
  organizerId: string;
  title: LocalizedLabel;
  category: CompetitionCategory;
  province: NepalProvince;
  district: string;
  status: CompetitionStatus;
  format: CompetitionFormat;
  dateLabel: string;
  entryFeeNpr: number;
  prizePoolNpr: number;
  slotsRemaining: number;
  verifiedLeaderboard: boolean;
  highlights: string[];
  summary: LocalizedLabel;
  rulesSummary: string;
  accentColor: string;
}

export interface CompetitionsFilter {
  query?: string;
  category?: CompetitionCategory | "all";
  province?: NepalProvince | "all";
  openOnly?: boolean;
}

export function filterCompetitions(
  competitions: Competition[],
  organizersById: Map<string, OrganizerEntity>,
  filter: CompetitionsFilter
): Competition[] {
  const q = filter.query?.trim().toLowerCase() ?? "";
  return competitions.filter((item) => {
    if (filter.category && filter.category !== "all" && item.category !== filter.category) {
      return false;
    }
    if (filter.province && filter.province !== "all" && item.province !== filter.province) {
      return false;
    }
    if (filter.openOnly && item.status !== "open") {
      return false;
    }
    if (!q) return true;
    const organizer = organizersById.get(item.organizerId);
    const haystack = [
      item.title.en,
      item.title.ne,
      item.district,
      item.province,
      item.dateLabel,
      item.summary.en,
      item.rulesSummary,
      ...item.highlights,
      organizer?.name.en ?? "",
      organizer?.name.ne ?? ""
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });
}

export function filterOrganizers(
  organizers: OrganizerEntity[],
  query: string,
  province: NepalProvince | "all"
): OrganizerEntity[] {
  const q = query.trim().toLowerCase();
  return organizers.filter((org) => {
    if (province !== "all" && org.province !== province) return false;
    if (!q) return true;
    const haystack = [
      org.name.en,
      org.name.ne,
      org.type,
      org.district,
      org.province,
      org.story.en,
      ...org.certifications
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });
}

export const CATEGORY_LABELS: Record<CompetitionCategory, LocalizedLabel> = {
  "trail-running": { en: "Trail & Sky Running", ne: "ट्रेल र स्काई रनिङ" },
  hackathon: { en: "Civic & AI Hackathons", ne: "सिभिक र एआई ह्याकाथन" },
  esports: { en: "Esports Tournaments", ne: "ई-स्पोर्ट्स प्रतियोगिता" },
  robotics: { en: "Robotics & Hardware", ne: "रोबोटिक्स र हार्डवेयर" },
  cycling: { en: "Mountain & Road Cycling", ne: "साइकल दौड" },
  "cultural-sports": { en: "Heritage & Folk Sports", ne: "परम्परागत खेलकुद" }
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
