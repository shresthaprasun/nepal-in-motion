import type { AmenityCategory } from "./types.js";

export const SITE_ID_PATTERN = /^[a-z0-9-]{1,64}$/;
export const REF_PATTERN = /^[a-zA-Z0-9_-]{1,64}$/;
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const FUNNEL_EVENTS = [
  "map_view",
  "stop_play",
  "paywall_open",
  "checkout_start",
  "pass_unlock",
  "offline_save"
] as const;

export type FunnelEventName = (typeof FUNNEL_EVENTS)[number];

export interface AmenityCategoryMeta {
  id: AmenityCategory;
  shortLabel: string;
  singularLabel: string;
}

export const AMENITY_CATEGORIES: readonly AmenityCategoryMeta[] = [
  { id: "restroom", shortLabel: "Restrooms", singularLabel: "Restroom" },
  {
    id: "shoe_stand",
    shortLabel: "Shoe Stands",
    singularLabel: "Shoe & Leather Stand"
  },
  {
    id: "water",
    shortLabel: "Drinking Water",
    singularLabel: "Drinking Water"
  },
  {
    id: "aarati_viewpoint",
    shortLabel: "Aarati Views",
    singularLabel: "Aarati Viewpoint"
  },
  {
    id: "partner_spot",
    shortLabel: "Local Spots",
    singularLabel: "Local Partner Spot"
  }
];

export const AMENITY_CATEGORY_BY_ID: Record<
  AmenityCategory,
  AmenityCategoryMeta
> = Object.fromEntries(
  AMENITY_CATEGORIES.map((meta) => [meta.id, meta])
) as Record<AmenityCategory, AmenityCategoryMeta>;
