import type {
  ElevationPoint,
  MapIconStamp,
  MapShape,
  RelevantAppLink,
  RestrictedZone,
  RouteDefinition,
  SiteConfig,
  SiteRegistryEntry,
  Stop,
  WalkMode
} from "@nepal-invites/shared";
import type { SiteBundle } from "./siteLoader";
import {
  readStorageJson,
  removeStorageKey,
  writeStorageJson
} from "./storage.js";

const EDITOR_STORAGE_PREFIX = "nepal_walk_editor_v1:";
const CUSTOM_SITES_INDEX_KEY = "nepal_walk_custom_sites_index_v1";
const CUSTOM_SITE_PREFIX = "nepal_walk_custom_site_v1:";

export interface EditorDraft {
  siteId: string;
  updatedAt: number;
  stops: Stop[];
  routes: Record<WalkMode, RouteDefinition>;
  restrictedZones: RestrictedZone[];
  shapes?: MapShape[];
  mapIcons?: MapIconStamp[];
  elevationPoints?: ElevationPoint[];
  northBearingDeg?: number;
  tilt25dDeg?: number;
}

export function loadEditorDraft(siteId: string): EditorDraft | null {
  const parsed = readStorageJson<EditorDraft>(
    `${EDITOR_STORAGE_PREFIX}${siteId}`
  );
  if (
    parsed &&
    parsed.siteId === siteId &&
    Array.isArray(parsed.stops) &&
    parsed.routes &&
    Array.isArray(parsed.restrictedZones)
  ) {
    return parsed;
  }
  return null;
}

export function saveEditorDraft(bundle: SiteBundle): void {
  const draft: EditorDraft = {
    siteId: bundle.config.siteId,
    updatedAt: Date.now(),
    stops: bundle.stops.map((s) => ({
      ...s,
      audioUrl: s.audioUrl.startsWith("blob:")
        ? `/sites/${bundle.config.siteId}/audio/${s.audioFileName ?? `${s.id}.wav`}`
        : s.audioUrl
    })),
    routes: bundle.routes,
    restrictedZones: bundle.config.restrictedZones,
    shapes: bundle.config.shapes ?? [],
    mapIcons: bundle.config.mapIcons ?? [],
    elevationPoints: bundle.config.elevationPoints ?? [],
    northBearingDeg: bundle.config.northBearingDeg ?? 0,
    tilt25dDeg: bundle.config.tilt25dDeg ?? 0
  };
  writeStorageJson(`${EDITOR_STORAGE_PREFIX}${bundle.config.siteId}`, draft);
}

export function clearEditorDraft(siteId: string): void {
  removeStorageKey(`${EDITOR_STORAGE_PREFIX}${siteId}`);
}

export function applyEditorDraft(
  baseBundle: SiteBundle,
  draft: EditorDraft | null
): SiteBundle {
  if (!draft) return baseBundle;
  return {
    ...baseBundle,
    config: {
      ...baseBundle.config,
      restrictedZones: draft.restrictedZones,
      shapes: draft.shapes ?? baseBundle.config.shapes ?? [],
      mapIcons: draft.mapIcons ?? baseBundle.config.mapIcons ?? [],
      elevationPoints:
        draft.elevationPoints ?? baseBundle.config.elevationPoints ?? [],
      northBearingDeg:
        draft.northBearingDeg ?? baseBundle.config.northBearingDeg ?? 0,
      tilt25dDeg: draft.tilt25dDeg ?? baseBundle.config.tilt25dDeg ?? 0
    },
    stops: draft.stops,
    routes: draft.routes
  };
}

export function exportBundleJson(bundle: SiteBundle): string {
  return JSON.stringify(
    {
      siteId: bundle.config.siteId,
      exportedAt: new Date().toISOString(),
      siteConfig: bundle.config,
      restrictedZones: bundle.config.restrictedZones,
      shapes: bundle.config.shapes ?? [],
      mapIcons: bundle.config.mapIcons ?? [],
      elevationPoints: bundle.config.elevationPoints ?? [],
      stops: bundle.stops,
      routes: bundle.routes
    },
    null,
    2
  );
}

export function listCustomSiteEntries(): SiteRegistryEntry[] {
  const parsed = readStorageJson<SiteRegistryEntry[]>(CUSTOM_SITES_INDEX_KEY);
  return Array.isArray(parsed) ? parsed : [];
}

export function loadCustomSiteBundle(siteId: string): SiteBundle | null {
  return readStorageJson<SiteBundle>(`${CUSTOM_SITE_PREFIX}${siteId}`);
}

export function saveCustomSiteBundle(bundle: SiteBundle): void {
  const siteId = bundle.config.siteId;
  const saved = writeStorageJson(`${CUSTOM_SITE_PREFIX}${siteId}`, bundle);
  if (!saved.ok) return;
  const existing = listCustomSiteEntries().filter((e) => e.siteId !== siteId);
  const entry: SiteRegistryEntry = {
    siteId,
    name: bundle.config.name,
    subtitle: bundle.config.tagline,
    status: "live",
    routePath: `/${siteId}`,
    passPriceUsd: bundle.config.passPriceUsd,
    stopCount: bundle.stops.length,
    initialVotes: 1,
    highlights: [
      "Custom 2D Map Studio Site",
      `${bundle.config.elevationPoints?.length ?? 0} Elevation Peaks`
    ]
  };
  writeStorageJson(CUSTOM_SITES_INDEX_KEY, [entry, ...existing]);
}

export function deleteCustomSiteBundle(siteId: string): void {
  removeStorageKey(`${CUSTOM_SITE_PREFIX}${siteId}`);
  removeStorageKey(`${EDITOR_STORAGE_PREFIX}${siteId}`);
  const next = listCustomSiteEntries().filter((e) => e.siteId !== siteId);
  writeStorageJson(CUSTOM_SITES_INDEX_KEY, next);
}

export function createNewSiteBundle(input: {
  siteId: string;
  name: string;
  shortName: string;
  tagline: string;
  imageDataUrl: string;
  imageWidth: number;
  imageHeight: number;
  north: number;
  south: number;
  west: number;
  east: number;
  northBearingDeg: number;
  tilt25dDeg: number;
  elevationPoints: ElevationPoint[];
  relevantApps?: RelevantAppLink[];
  defaultAudioUrl?: string;
}): SiteBundle {
  const latSpan = Math.max(0.0005, input.north - input.south);
  const lngSpan = Math.max(0.0005, input.east - input.west);
  const aspect = input.imageWidth / Math.max(1, input.imageHeight);
  // Fit rectangular image cleanly inside a square CRS.Simple world without cropping
  let worldNorth = input.north;
  let worldSouth = input.south;
  let worldWest = input.west;
  let worldEast = input.east;
  if (aspect >= 1) {
    const targetLatSpan = latSpan * aspect;
    const padLat = (targetLatSpan - latSpan) / 2;
    worldNorth = Number((input.north + padLat).toFixed(5));
    worldSouth = Number((input.south - padLat).toFixed(5));
  } else {
    const targetLngSpan = lngSpan / aspect;
    const padLng = (targetLngSpan - lngSpan) / 2;
    worldWest = Number((input.west - padLng).toFixed(5));
    worldEast = Number((input.east + padLng).toFixed(5));
  }

  const centerLat = Number(((input.north + input.south) / 2).toFixed(5));
  const centerLng = Number(((input.west + input.east) / 2).toFixed(5));

  const config: SiteConfig = {
    siteId: input.siteId,
    name: input.name,
    shortName: input.shortName || input.name,
    tagline: input.tagline || "Custom self-guided heritage walk",
    currency: "USD",
    passPriceUsd: 4.99,
    passTitle: `${input.shortName || input.name} Audio Walk Pass`,
    defaultCenter: [centerLat, centerLng],
    defaultZoom: 2,
    minZoom: 0,
    maxZoom: 5,
    maxNativeZoom: 3,
    mapSize: 256,
    geoBounds: {
      north: worldNorth,
      south: worldSouth,
      west: worldWest,
      east: worldEast
    },
    northBearingDeg: input.northBearingDeg,
    tilt25dDeg: input.tilt25dDeg,
    tileUrlTemplate: "",
    tilesManifestUrl: "",
    officialMapOverlay: {
      url: input.imageDataUrl,
      label: `${input.shortName || input.name} 2D Map`,
      bounds: {
        north: input.north,
        south: input.south,
        west: input.west,
        east: input.east
      },
      defaultVisible: true,
      defaultOpacity: 0.9
    },
    etiquetteRules: [
      "Respect local heritage customs, sacred thresholds, and photography guidelines."
    ],
    restrictedZones: [],
    shapes: [],
    mapIcons: [],
    elevationPoints: input.elevationPoints,
    relevantApps: input.relevantApps ?? [],
    aaratiTimingSummary: "Check local timings for evening ceremonies and rituals."
  };

  const firstStop: Stop = {
    id: `${input.siteId}-stop-01`,
    order: 1,
    title: "Entrance & Orientation",
    description: "Starting point for this self-guided heritage walk.",
    icon: "gate",
    modes: ["sightseeing", "worship"],
    isFree: true,
    coords: [centerLat, centerLng],
    durationSec: 20,
    audioUrl:
      input.defaultAudioUrl || "/sites/pashupati/audio/01-west-gate.wav",
    etiquetteNote: "Remove shoes where requested and keep walkways clear.",
    restrictedForNonHindus: false,
    transcript: "Welcome to this self-guided heritage walk.",
    highlights: ["Main entrance & orientation"]
  };

  return {
    config,
    stops: [firstStop],
    routes: {
      sightseeing: {
        mode: "sightseeing",
        label: "Sightseeing",
        subtitle: "Architecture, stories & viewpoints",
        estimatedMinutes: 45,
        distanceKm: 1.0,
        directed: true,
        stopIds: [firstStop.id],
        pathCoords: [firstStop.coords]
      },
      worship: {
        mode: "worship",
        label: "Worship",
        subtitle: "Devotional sequence & shrines",
        estimatedMinutes: 45,
        distanceKm: 1.0,
        directed: true,
        stopIds: [firstStop.id],
        pathCoords: [firstStop.coords]
      }
    },
    amenities: [],
    tileUrls: []
  };
}
