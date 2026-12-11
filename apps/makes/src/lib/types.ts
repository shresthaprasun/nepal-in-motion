import {
  type LocalizedLabel,
  matchesSearchQuery,
  NEPAL_PROVINCES,
  type NepalProvince
} from "@nepal-in-motion/shared";

export { NEPAL_PROVINCES, type LocalizedLabel, type NepalProvince };

export type GoodCategory =
  | "textiles"
  | "food-tea"
  | "handicraft"
  | "wellness"
  | "tech-design"
  | "apparel";

export type EntityType =
  | "Artisan Cooperative"
  | "Family Workshop"
  | "Social Enterprise"
  | "Independent Brand"
  | "Tech Studio";

export interface NepaliEntity {
  id: string;
  name: LocalizedLabel;
  type: EntityType;
  province: NepalProvince;
  district: string;
  foundedYear: number;
  teamSize: string;
  verifiedMadeInNepal: boolean;
  certifications: string[];
  story: LocalizedLabel;
  website?: string;
}

export interface MadeGood {
  id: string;
  entityId: string;
  title: LocalizedLabel;
  category: GoodCategory;
  province: NepalProvince;
  district: string;
  priceNpr: number;
  materials: string[];
  originBadges: string[];
  exportReady: boolean;
  summary: LocalizedLabel;
  craftStory: string;
  accentColor: string;
}

export interface GoodsFilter {
  query?: string;
  category?: GoodCategory | "all";
  province?: NepalProvince | "all";
  exportOnly?: boolean;
}

export function filterGoods(
  goods: MadeGood[],
  entitiesById: Map<string, NepaliEntity>,
  filter: GoodsFilter
): MadeGood[] {
  return goods.filter((item) => {
    if (filter.category && filter.category !== "all" && item.category !== filter.category) {
      return false;
    }
    if (filter.province && filter.province !== "all" && item.province !== filter.province) {
      return false;
    }
    if (filter.exportOnly && !item.exportReady) {
      return false;
    }
    const entity = entitiesById.get(item.entityId);
    return matchesSearchQuery(filter.query, [
      item.title.en,
      item.title.ne,
      item.district,
      item.province,
      item.summary.en,
      item.craftStory,
      ...item.materials,
      ...item.originBadges,
      entity?.name.en,
      entity?.name.ne
    ]);
  });
}

export function filterEntities(
  entities: NepaliEntity[],
  query: string,
  province: NepalProvince | "all"
): NepaliEntity[] {
  return entities.filter((entity) => {
    if (province !== "all" && entity.province !== province) return false;
    return matchesSearchQuery(query, [
      entity.name.en,
      entity.name.ne,
      entity.type,
      entity.district,
      entity.province,
      entity.story.en,
      ...entity.certifications
    ]);
  });
}

export const CATEGORY_LABELS: Record<GoodCategory, LocalizedLabel> = {
  textiles: { en: "Textiles & Fiber", ne: "कपडा र रेशा" },
  "food-tea": { en: "Food, Tea & Coffee", ne: "खाना, चिया र कफी" },
  handicraft: { en: "Handicraft & Metal", ne: "हस्तकला र धातु" },
  wellness: { en: "Wellness & Botanicals", ne: "आयुर्वेद र जडिबुटी" },
  "tech-design": { en: "Tech & Design", ne: "प्रविधि र डिजाइन" },
  apparel: { en: "Apparel & Gear", ne: "पहिरन र गियर" }
};
