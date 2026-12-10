import type {
  AmenitiesFile,
  Amenity,
  RouteDefinition,
  RoutesFile,
  SiteConfig,
  SiteRegistryFile,
  Stop,
  StopsFile,
  WalkMode
} from "@nepal-in-motion/shared";
import { loadCustomSiteBundle } from "./editorStorage";

export class SiteNotFoundError extends Error {
  readonly siteId: string;

  constructor(siteId: string, message?: string) {
    super(message ?? `Heritage site "${siteId}" was not found`);
    this.name = "SiteNotFoundError";
    this.siteId = siteId;
  }
}

export interface SiteBundle {
  config: SiteConfig;
  stops: Stop[];
  routes: Record<WalkMode, RouteDefinition>;
  amenities: Amenity[];
  tileUrls: string[];
}

const VALID_SITE_ID = /^[a-z0-9-]+$/;

async function fetchJsonOrThrow<T>(url: string, siteId?: string): Promise<T> {
  const res = await fetch(url);
  if (res.status === 404 && siteId) {
    throw new SiteNotFoundError(siteId);
  }
  if (!res.ok) {
    throw new Error(`Failed to fetch ${url} (HTTP ${res.status})`);
  }
  return (await res.json()) as T;
}

function extractTileUrls(manifest: unknown): string[] {
  if (!manifest) return [];
  if (Array.isArray(manifest)) {
    return manifest
      .map((item) => {
        if (typeof item === "string") return item;
        if (item && typeof item === "object" && "url" in item) {
          return String((item as { url: unknown }).url);
        }
        return "";
      })
      .filter(Boolean);
  }
  if (typeof manifest === "object") {
    const obj = manifest as {
      tiles?: unknown;
      urls?: unknown;
      files?: unknown;
    };
    const candidate = obj.tiles ?? obj.urls ?? obj.files;
    if (Array.isArray(candidate)) {
      return extractTileUrls(candidate);
    }
  }
  return [];
}

export async function loadRegistry(): Promise<SiteRegistryFile> {
  return fetchJsonOrThrow<SiteRegistryFile>("/sites/registry.json");
}

export async function loadSiteBundle(siteId: string): Promise<SiteBundle> {
  const normalized = siteId.trim().toLowerCase();
  if (!normalized || !VALID_SITE_ID.test(normalized)) {
    throw new SiteNotFoundError(siteId);
  }

  // Check custom Studio sites created by Super Admin / Editors first
  const customSite = loadCustomSiteBundle(normalized);
  if (customSite) {
    return customSite;
  }

  const basePath = `/sites/${normalized}`;
  const config = await fetchJsonOrThrow<SiteConfig>(
    `${basePath}/site.config.json`,
    normalized
  );

  const manifestUrl = config.tilesManifestUrl || `${basePath}/tiles-manifest.json`;

  const [stopsFile, routesFile, amenitiesFile, manifest] = await Promise.all([
    fetchJsonOrThrow<StopsFile>(`${basePath}/stops.json`, normalized),
    fetchJsonOrThrow<RoutesFile>(`${basePath}/routes.json`, normalized),
    fetchJsonOrThrow<AmenitiesFile>(`${basePath}/amenities.json`, normalized),
    fetchJsonOrThrow<unknown>(manifestUrl).catch(() => [])
  ]);

  const sortedStops = [...stopsFile.stops].sort((a, b) => a.order - b.order);

  return {
    config,
    stops: sortedStops,
    routes: routesFile.routes,
    amenities: amenitiesFile.amenities,
    tileUrls: extractTileUrls(manifest)
  };
}
