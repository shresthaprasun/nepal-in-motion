import { loadCustomSiteBundle } from "./editorStorage.js";
import type { SiteBundle } from "./siteLoader.js";
import { readStorageJson, writeStorageJson } from "./storage.js";

function isCacheableHttpUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("data:") || trimmed.startsWith("blob:")) return false;
  return (
    trimmed.startsWith("/") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://")
  );
}

export const OFFLINE_CACHE_NAME = "nepal-walk-offline-v1";
const OFFLINE_META_PREFIX = "nepal_walk_offline:";

export interface OfflineSiteMetadata {
  siteId: string;
  offlineEnabled: boolean;
  savedAt: number;
  totalBytes: number;
  fileCount: number;
  includesPaidAudio: boolean;
}

export interface OfflineProgress {
  completed: number;
  total: number;
  bytes: number;
  currentUrl?: string;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 MB";
  const mb = bytes / (1024 * 1024);
  if (mb >= 0.1) {
    return `${mb.toFixed(1)} MB`;
  }
  const kb = Math.max(1, Math.round(bytes / 1024));
  return `${kb} KB`;
}

export function getOfflineMetadata(siteId: string): OfflineSiteMetadata | null {
  const parsed = readStorageJson<OfflineSiteMetadata>(
    `${OFFLINE_META_PREFIX}${siteId}`
  );
  if (parsed && parsed.siteId === siteId && parsed.offlineEnabled) {
    return parsed;
  }
  return null;
}

export function isOfflineSaved(siteId: string): boolean {
  return Boolean(getOfflineMetadata(siteId)?.offlineEnabled);
}

function saveOfflineMetadata(meta: OfflineSiteMetadata): void {
  writeStorageJson(`${OFFLINE_META_PREFIX}${meta.siteId}`, meta);
}

async function fetchAndCacheUrl(
  cache: Cache,
  url: string
): Promise<number> {
  const res = await fetch(url);
  if (res.status !== 200) {
    throw new Error(`Expected HTTP 200 for ${url}, got ${res.status}`);
  }
  const contentLengthHeader = res.headers.get("content-length");
  let byteLength = contentLengthHeader
    ? Number.parseInt(contentLengthHeader, 10)
    : Number.NaN;
  const clone = res.clone();
  if (!Number.isFinite(byteLength) || byteLength <= 0) {
    const buf = await res.clone().arrayBuffer();
    byteLength = buf.byteLength;
  }
  await cache.put(url, clone);
  return Number.isFinite(byteLength) ? byteLength : 0;
}

async function cacheUrlsWithConcurrency(
  cache: Cache,
  urls: string[],
  onProgress?: (progress: OfflineProgress) => void,
  concurrency = 6
): Promise<{ totalBytes: number; fileCount: number }> {
  let completed = 0;
  let totalBytes = 0;
  let cursor = 0;
  const total = urls.length;

  async function worker(): Promise<void> {
    while (cursor < total) {
      const idx = cursor;
      cursor += 1;
      const url = urls[idx];
      const bytes = await fetchAndCacheUrl(cache, url);
      totalBytes += bytes;
      completed += 1;
      onProgress?.({
        completed,
        total,
        bytes: totalBytes,
        currentUrl: url
      });
    }
  }

  const workerCount = Math.min(concurrency, Math.max(1, total));
  await Promise.all(Array.from({ length: workerCount }, () => worker()));

  return { totalBytes, fileCount: total };
}

export async function saveSiteForOffline(
  bundle: SiteBundle,
  options: {
    isUnlocked: boolean;
    onProgress?: (progress: OfflineProgress) => void;
  }
): Promise<OfflineSiteMetadata> {
  if (typeof window === "undefined" || !("caches" in window)) {
    throw new Error("Offline Cache Storage is not supported in this browser.");
  }

  const siteId = bundle.config.siteId;
  const isCustomLocalSite = Boolean(loadCustomSiteBundle(siteId));
  const basePath = `/sites/${siteId}`;
  const jsonUrls = isCustomLocalSite
    ? []
    : [
        `${basePath}/site.config.json`,
        `${basePath}/stops.json`,
        `${basePath}/routes.json`,
        `${basePath}/amenities.json`,
        bundle.config.tilesManifestUrl || `${basePath}/tiles-manifest.json`
      ];

  const audioUrls = bundle.stops
    .filter((stop) => stop.isFree || options.isUnlocked)
    .map((stop) => stop.audioUrl)
    .filter(isCacheableHttpUrl);

  const overlayUrls = [
    bundle.config.vectorMapUrl,
    bundle.config.officialMapOverlay?.url
  ].filter((u): u is string => Boolean(u && isCacheableHttpUrl(u)));

  const allUrls = Array.from(
    new Set([
      ...jsonUrls,
      ...overlayUrls,
      ...bundle.tileUrls.filter(isCacheableHttpUrl),
      ...audioUrls
    ])
  );

  const cache = await window.caches.open(OFFLINE_CACHE_NAME);
  const { totalBytes, fileCount } = await cacheUrlsWithConcurrency(
    cache,
    allUrls,
    options.onProgress
  );

  const meta: OfflineSiteMetadata = {
    siteId,
    offlineEnabled: true,
    savedAt: Date.now(),
    totalBytes,
    fileCount,
    includesPaidAudio: options.isUnlocked
  };
  saveOfflineMetadata(meta);
  return meta;
}

export async function cacheRemainingUnlockedAudio(
  bundle: SiteBundle,
  onProgress?: (progress: OfflineProgress) => void
): Promise<OfflineSiteMetadata | null> {
  const siteId = bundle.config.siteId;
  const existing = getOfflineMetadata(siteId);
  if (!existing || typeof window === "undefined" || !("caches" in window)) {
    return null;
  }

  const cache = await window.caches.open(OFFLINE_CACHE_NAME);
  const paidAudioUrls = bundle.stops
    .filter((stop) => !stop.isFree)
    .map((stop) => stop.audioUrl);

  const missingUrls: string[] = [];
  for (const url of paidAudioUrls) {
    const match = await cache.match(url);
    if (!match) {
      missingUrls.push(url);
    }
  }

  if (missingUrls.length === 0) {
    const updated: OfflineSiteMetadata = {
      ...existing,
      includesPaidAudio: true
    };
    saveOfflineMetadata(updated);
    return updated;
  }

  const { totalBytes, fileCount } = await cacheUrlsWithConcurrency(
    cache,
    missingUrls,
    onProgress,
    4
  );

  const updated: OfflineSiteMetadata = {
    ...existing,
    savedAt: Date.now(),
    totalBytes: existing.totalBytes + totalBytes,
    fileCount: existing.fileCount + fileCount,
    includesPaidAudio: true
  };
  saveOfflineMetadata(updated);
  return updated;
}
