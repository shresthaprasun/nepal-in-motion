export type WalkMode = "sightseeing" | "worship";

export type StopIconType =
  | "number"
  | "temple"
  | "pagoda"
  | "tree"
  | "pine"
  | "bridge"
  | "chaitya"
  | "ghat"
  | "gate"
  | "bell"
  | "flame"
  | "water"
  | "shoe_stand"
  | "restroom"
  | "coffee"
  | "warning"
  | "star";

export type AmenityCategory =
  | "restroom"
  | "shoe_stand"
  | "water"
  | "aarati_viewpoint"
  | "partner_spot";

export interface GeoBounds {
  north: number;
  south: number;
  west: number;
  east: number;
}

export interface RestrictedZone {
  id: string;
  label: string;
  badgeText: string;
  description: string;
  polygon: [number, number][];
}

export interface MapHighlightBorder {
  id: string;
  label: string;
  color: string;
  strokeWidth?: number;
  dashed?: boolean;
  polygon: [number, number][];
}

export interface OfficialMapOverlayConfig {
  url: string;
  label?: string;
  bounds?: GeoBounds;
  defaultVisible?: boolean;
  defaultOpacity?: number;
  highlightBorders?: MapHighlightBorder[];
}

export type MapShapeGeometry = "linestrip" | "polygon";
export type PolygonKind = "border" | "zone";
export type MapShapeRole =
  | "zone"
  | "border"
  | "route"
  | "river"
  | "temple"
  | "restricted_zone"
  | "elevation"
  | "other";

export interface MapShape {
  id: string;
  geometry: MapShapeGeometry;
  polygonKind?: PolygonKind;
  role?: MapShapeRole;
  label: string;
  description?: string;
  color: string;
  strokeWidth?: number;
  dashed?: boolean;
  icon?: StopIconType;
  elevationMeters?: number;
  points: [number, number][];
}

export interface MapIconStamp {
  id: string;
  icon: StopIconType;
  label: string;
  description?: string;
  coords: [number, number];
  rotationDeg: number;
  scale?: number;
  color?: string;
}

export interface ElevationPoint {
  id: string;
  label?: string;
  coords: [number, number];
  elevationMeters: number;
  radiusMeters: number;
}

export interface RelevantAppLink {
  id: string;
  name: string;
  url: string;
  category?: string;
  description?: string;
}

export interface SiteConfig {
  siteId: string;
  name: string;
  shortName: string;
  tagline: string;
  unescoYear?: number;
  currency: "USD";
  passPriceUsd: number;
  passTitle: string;
  defaultCenter: [number, number];
  defaultZoom: number;
  minZoom: number;
  maxZoom: number;
  maxNativeZoom: number;
  mapSize: number;
  geoBounds: GeoBounds;
  northBearingDeg?: number;
  tilt25dDeg?: number;
  tileUrlTemplate: string;
  tilesManifestUrl: string;
  vectorMapUrl?: string;
  officialMapOverlay?: OfficialMapOverlayConfig;
  etiquetteRules: string[];
  restrictedZones: RestrictedZone[];
  shapes?: MapShape[];
  mapIcons?: MapIconStamp[];
  elevationPoints?: ElevationPoint[];
  relevantApps?: RelevantAppLink[];
  aaratiTimingSummary: string;
}

export interface Stop {
  id: string;
  order: number;
  title: string;
  description?: string;
  icon?: StopIconType;
  modes: WalkMode[];
  isFree: boolean;
  coords: [number, number];
  durationSec: number;
  audioUrl: string;
  audioFileName?: string;
  etiquetteNote: string;
  restrictedForNonHindus: boolean;
  restrictedNotice?: string;
  transcript: string;
  highlights: string[];
}

export interface StopsFile {
  siteId: string;
  stops: Stop[];
}

export type RouteNodeType = "spot" | "waypoint";

export interface RouteNode {
  id: string;
  type: RouteNodeType;
  stopId?: string;
  coords: [number, number];
}

export interface RouteDefinition {
  mode: WalkMode;
  label: string;
  subtitle: string;
  estimatedMinutes: number;
  distanceKm: number;
  directed?: boolean;
  stopIds: string[];
  pathCoords: [number, number][];
  nodes?: RouteNode[];
}

export interface RoutesFile {
  siteId: string;
  routes: Record<WalkMode, RouteDefinition>;
}

export interface Amenity {
  id: string;
  category: AmenityCategory;
  name: string;
  coords: [number, number];
  description: string;
  tip?: string;
  hours?: string;
  isPartnerRecommended?: boolean;
}

export interface AmenitiesFile {
  siteId: string;
  amenities: Amenity[];
}

export interface SiteRegistryEntry {
  siteId: string;
  name: string;
  subtitle: string;
  status: "live" | "upcoming";
  routePath: string;
  passPriceUsd?: number;
  stopCount?: number;
  initialVotes: number;
  highlights: string[];
}

export interface SiteRegistryFile {
  valleyPassPriceUsd: number;
  sites: SiteRegistryEntry[];
}

export interface EntitlementPayload {
  siteId: string;
  passType: "single" | "valley";
  sessionId: string;
  email?: string;
  ref?: string;
  iat: number;
}

export interface EditorCapabilityPayload {
  role: "super_admin" | "editor";
  siteId: string; // "*" for all sites or specific siteId
  label?: string;
  iat: number;
  exp?: number;
}
