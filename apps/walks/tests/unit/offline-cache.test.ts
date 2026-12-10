import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SiteBundle } from "../../src/lib/siteLoader.ts";
import {
  cacheRemainingUnlockedAudio,
  formatBytes,
  getOfflineMetadata,
  isOfflineSaved,
  OFFLINE_CACHE_NAME,
  saveSiteForOffline
} from "../../src/lib/offlineCache.ts";

class MemoryStorage {
  private map = new Map<string, string>();
  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
  clear(): void {
    this.map.clear();
  }
}

class MemoryCache {
  readonly store = new Map<string, Response>();
  async put(req: RequestInfo | URL, res: Response): Promise<void> {
    this.store.set(String(req), res);
  }
  async match(req: RequestInfo | URL): Promise<Response | undefined> {
    return this.store.get(String(req));
  }
}

function makeBundle(): SiteBundle {
  return {
    config: {
      siteId: "pashupati",
      name: "Pashupatinath Temple Complex",
      shortName: "Pashupatinath",
      tagline: "Audio Walk",
      currency: "USD",
      passPriceUsd: 4.99,
      passTitle: "Pashupatinath Audio Walk Pass",
      defaultCenter: [27.7105, 85.3492],
      defaultZoom: 2,
      minZoom: 0,
      maxZoom: 4,
      maxNativeZoom: 3,
      mapSize: 256,
      geoBounds: { north: 27.713, south: 27.7075, west: 85.346, east: 85.3525 },
      tileUrlTemplate: "/sites/pashupati/map-tiles/{z}/{x}/{y}.webp",
      tilesManifestUrl: "/sites/pashupati/tiles-manifest.json",
      etiquetteRules: [],
      restrictedZones: [],
      aaratiTimingSummary: "Evening"
    },
    stops: [
      {
        id: "stop-01",
        order: 1,
        title: "West Gate",
        modes: ["sightseeing", "worship"],
        isFree: true,
        coords: [27.7104, 85.3474],
        durationSec: 20,
        audioUrl: "/sites/pashupati/audio/01-west-gate.wav",
        etiquetteNote: "Remove shoes",
        restrictedForNonHindus: false,
        transcript: "Welcome",
        highlights: []
      },
      {
        id: "stop-02",
        order: 2,
        title: "Main Courtyard",
        modes: ["worship"],
        isFree: false,
        coords: [27.7104, 85.3484],
        durationSec: 20,
        audioUrl: "/sites/pashupati/audio/02-main-courtyard-nandi.wav",
        etiquetteNote: "Hindus only",
        restrictedForNonHindus: true,
        transcript: "Courtyard",
        highlights: []
      },
      {
        id: "stop-03",
        order: 3,
        title: "Garbhagriha",
        modes: ["worship"],
        isFree: false,
        coords: [27.7105, 85.3487],
        durationSec: 19,
        audioUrl: "/sites/pashupati/audio/03-garbhagriha-lingam.wav",
        etiquetteNote: "Keep silent",
        restrictedForNonHindus: true,
        transcript: "Sanctum",
        highlights: []
      }
    ],
    routes: {
      sightseeing: {
        mode: "sightseeing",
        label: "Sightseeing",
        subtitle: "Sights",
        estimatedMinutes: 60,
        distanceKm: 1.4,
        stopIds: ["stop-01"],
        pathCoords: [[27.7104, 85.3474]]
      },
      worship: {
        mode: "worship",
        label: "Worship",
        subtitle: "Worship",
        estimatedMinutes: 70,
        distanceKm: 1.5,
        stopIds: ["stop-01", "stop-02", "stop-03"],
        pathCoords: [[27.7104, 85.3474]]
      }
    },
    amenities: [],
    tileUrls: ["/sites/pashupati/map-tiles/0/0/0.webp"]
  };
}

describe("offlineCache.ts", () => {
  let memoryStorage: MemoryStorage;
  let memoryCache: MemoryCache;

  beforeEach(() => {
    memoryStorage = new MemoryStorage();
    memoryCache = new MemoryCache();
    vi.stubGlobal("window", {
      localStorage: memoryStorage,
      caches: {
        open: vi.fn(async (name: string) => {
          expect(name).toBe(OFFLINE_CACHE_NAME);
          return memoryCache;
        })
      }
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("rejects HTTP 206 Partial Content responses before caching", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith(".wav")) {
          return new Response(new Uint8Array(64), {
            status: 206,
            headers: { "Content-Length": "64" }
          });
        }
        return new Response("{}", {
          status: 200,
          headers: { "Content-Length": "2" }
        });
      })
    );

    await expect(
      saveSiteForOffline(makeBundle(), { isUnlocked: false })
    ).rejects.toThrow(/Expected HTTP 200.*got 206/);
    expect(isOfflineSaved("pashupati")).toBe(false);
  });

  it("caches JSONs, tiles, and only free audio when locked, then downloads only missing paid stops on unlock", async () => {
    const requestedUrls: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        requestedUrls.push(url);
        const body = new Uint8Array(1024);
        return new Response(body, {
          status: 200,
          headers: { "Content-Length": String(body.byteLength) }
        });
      })
    );

    const bundle = makeBundle();
    const metaLocked = await saveSiteForOffline(bundle, { isUnlocked: false });

    expect(metaLocked.siteId).toBe("pashupati");
    expect(metaLocked.offlineEnabled).toBe(true);
    expect(metaLocked.includesPaidAudio).toBe(false);
    // 5 JSONs + 1 tile + 1 free audio = 7 files
    expect(metaLocked.fileCount).toBe(7);
    expect(metaLocked.totalBytes).toBe(7 * 1024);
    expect(isOfflineSaved("pashupati")).toBe(true);
    expect(getOfflineMetadata("pashupati")?.fileCount).toBe(7);

    // Stop 02 & Stop 03 should NOT have been cached yet
    expect(memoryCache.store.has("/sites/pashupati/audio/01-west-gate.wav")).toBe(true);
    expect(memoryCache.store.has("/sites/pashupati/audio/02-main-courtyard-nandi.wav")).toBe(false);
    expect(memoryCache.store.has("/sites/pashupati/audio/03-garbhagriha-lingam.wav")).toBe(false);

    // Pre-cache stop-02 to verify cacheRemainingUnlockedAudio downloads ONLY missing paid stops
    await memoryCache.put(
      "/sites/pashupati/audio/02-main-courtyard-nandi.wav",
      new Response(new Uint8Array(512), { status: 200 })
    );
    requestedUrls.length = 0;

    const metaUnlocked = await cacheRemainingUnlockedAudio(bundle);
    expect(metaUnlocked).not.toBeNull();
    expect(metaUnlocked?.includesPaidAudio).toBe(true);
    expect(requestedUrls).toEqual(["/sites/pashupati/audio/03-garbhagriha-lingam.wav"]);
    expect(metaUnlocked?.fileCount).toBe(8);
    expect(metaUnlocked?.totalBytes).toBe(8 * 1024);
  });

  it("formats byte sizes cleanly for UI labels", () => {
    expect(formatBytes(0)).toBe("0 MB");
    expect(formatBytes(5120)).toBe("5 KB");
    expect(formatBytes(4.8 * 1024 * 1024)).toBe("4.8 MB");
  });
});
