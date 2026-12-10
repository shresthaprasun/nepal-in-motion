import fs from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  isWithinGeoBounds,
  type AmenitiesFile,
  type AmenityCategory,
  type RoutesFile,
  type SiteConfig,
  type SiteRegistryFile,
  type StopsFile
} from "@nepal-in-motion/shared";
import { loadSiteBundle, SiteNotFoundError } from "../../src/lib/siteLoader.ts";

const WALK_ROOT = path.resolve(import.meta.dirname, "../..");
const PUBLIC_SITES_DIR = path.join(WALK_ROOT, "public", "sites");
const PASHUPATI_DIR = path.join(PUBLIC_SITES_DIR, "pashupati");

function readJson<T>(filePath: string): T {
  return JSON.parse(fs.readFileSync(filePath, "utf8")) as T;
}

describe("Pashupati data pack & asset invariants", () => {
  it("validates registry.json has live pashupati and 4 upcoming sites", () => {
    const registry = readJson<SiteRegistryFile>(path.join(PUBLIC_SITES_DIR, "registry.json"));
    expect(registry.valleyPassPriceUsd).toBe(14.99);
    const live = registry.sites.filter((s) => s.status === "live");
    const upcoming = registry.sites.filter((s) => s.status === "upcoming");
    expect(live.map((s) => s.siteId)).toEqual(["pashupati"]);
    expect(live[0].passPriceUsd).toBe(4.99);
    expect(live[0].stopCount).toBe(12);
    expect(upcoming.map((s) => s.siteId)).toEqual([
      "boudhanath",
      "swayambhunath",
      "patan",
      "bhaktapur"
    ]);
  });

  it("validates site.config.json, 12 stops, Stop #1 free, Stops #2-#12 paid, and non-Hindu restricted sanctum", () => {
    const config = readJson<SiteConfig>(path.join(PASHUPATI_DIR, "site.config.json"));
    const stopsFile = readJson<StopsFile>(path.join(PASHUPATI_DIR, "stops.json"));
    const routesFile = readJson<RoutesFile>(path.join(PASHUPATI_DIR, "routes.json"));
    const amenitiesFile = readJson<AmenitiesFile>(path.join(PASHUPATI_DIR, "amenities.json"));

    expect(config.siteId).toBe("pashupati");
    expect(config.passPriceUsd).toBe(4.99);
    expect(config.etiquetteRules.length).toBeGreaterThanOrEqual(5);
    expect(config.restrictedZones.length).toBeGreaterThanOrEqual(1);
    expect(config.restrictedZones[0].badgeText).toMatch(/Hindus Only/i);
    expect(config.aaratiTimingSummary.length).toBeGreaterThan(20);

    expect(stopsFile.siteId).toBe("pashupati");
    expect(stopsFile.stops).toHaveLength(12);

    const sortedStops = [...stopsFile.stops].sort((a, b) => a.order - b.order);
    expect(sortedStops[0].order).toBe(1);
    expect(sortedStops[0].isFree).toBe(true);
    for (let i = 1; i < sortedStops.length; i += 1) {
      expect(sortedStops[i].order).toBe(i + 1);
      expect(sortedStops[i].isFree).toBe(false);
    }

    // All stops and route coordinates fall strictly inside site geoBounds
    for (const stop of sortedStops) {
      expect(isWithinGeoBounds(stop.coords, config.geoBounds)).toBe(true);
      expect(stop.durationSec).toBeGreaterThan(0);
      expect(stop.transcript.length).toBeGreaterThan(30);
      expect(stop.etiquetteNote.length).toBeGreaterThan(10);
    }

    const restrictedStops = sortedStops.filter((s) => s.restrictedForNonHindus);
    expect(restrictedStops.map((s) => s.id)).toEqual(["stop-02", "stop-03"]);
    for (const rs of restrictedStops) {
      expect(rs.restrictedNotice).toBeTruthy();
    }

    // Routes reference valid stopIds and Sightseeing excludes non-Hindu restricted stops
    const stopIdSet = new Set(sortedStops.map((s) => s.id));
    for (const mode of ["sightseeing", "worship"] as const) {
      const route = routesFile.routes[mode];
      expect(route).toBeDefined();
      expect(route.stopIds.length).toBeGreaterThanOrEqual(8);
      for (const id of route.stopIds) {
        expect(stopIdSet.has(id)).toBe(true);
      }
      for (const pt of route.pathCoords) {
        expect(isWithinGeoBounds(pt, config.geoBounds)).toBe(true);
      }
    }
    expect(routesFile.routes.sightseeing.stopIds).not.toContain("stop-02");
    expect(routesFile.routes.sightseeing.stopIds).not.toContain("stop-03");
    expect(routesFile.routes.worship.stopIds).toContain("stop-02");
    expect(routesFile.routes.worship.stopIds).toContain("stop-03");

    // Amenities cover all 5 categories + partner recommendations
    const requiredCategories: AmenityCategory[] = [
      "restroom",
      "shoe_stand",
      "water",
      "aarati_viewpoint",
      "partner_spot"
    ];
    const presentCategories = new Set(amenitiesFile.amenities.map((a) => a.category));
    for (const cat of requiredCategories) {
      expect(presentCategories.has(cat)).toBe(true);
    }
    const partnerSpots = amenitiesFile.amenities.filter((a) => a.category === "partner_spot");
    expect(partnerSpots.length).toBeGreaterThanOrEqual(2);
    expect(partnerSpots.some((a) => a.isPartnerRecommended)).toBe(true);
    for (const amenity of amenitiesFile.amenities) {
      expect(isWithinGeoBounds(amenity.coords, config.geoBounds)).toBe(true);
    }
  });

  it("verifies 85 valid .webp map tiles, 12 valid .wav audio files, and total pack < 15 MB", () => {
    const manifest = readJson<{
      siteId: string;
      totalTiles: number;
      tiles: Array<{ z: number; x: number; y: number; url: string; bytes: number }>;
    }>(path.join(PASHUPATI_DIR, "tiles-manifest.json"));
    const stopsFile = readJson<StopsFile>(path.join(PASHUPATI_DIR, "stops.json"));

    expect(manifest.siteId).toBe("pashupati");
    expect(manifest.totalTiles).toBe(85);
    expect(manifest.tiles).toHaveLength(85);

    let totalBytes = 0;

    // JSON config files size
    for (const jsonName of [
      "site.config.json",
      "stops.json",
      "routes.json",
      "amenities.json",
      "tiles-manifest.json"
    ]) {
      totalBytes += fs.statSync(path.join(PASHUPATI_DIR, jsonName)).size;
    }

    // Verify every tile exists and has valid WebP RIFF/WEBP header
    for (const tile of manifest.tiles) {
      const rel = tile.url.replace(/^\/sites\/pashupati\//, "");
      const tilePath = path.join(PASHUPATI_DIR, rel);
      expect(fs.existsSync(tilePath)).toBe(true);
      const buf = fs.readFileSync(tilePath);
      expect(buf.subarray(0, 4).toString("ascii")).toBe("RIFF");
      expect(buf.subarray(8, 12).toString("ascii")).toBe("WEBP");
      totalBytes += buf.byteLength;
    }

    // Verify all 12 audio files exist and have valid RIFF/WAVE header
    expect(stopsFile.stops).toHaveLength(12);
    for (const stop of stopsFile.stops) {
      const rel = stop.audioUrl.replace(/^\/sites\/pashupati\//, "");
      const audioPath = path.join(PASHUPATI_DIR, rel);
      expect(fs.existsSync(audioPath)).toBe(true);
      const buf = fs.readFileSync(audioPath);
      expect(buf.subarray(0, 4).toString("ascii")).toBe("RIFF");
      expect(buf.subarray(8, 12).toString("ascii")).toBe("WAVE");
      totalBytes += buf.byteLength;
    }

    // Strict < 15 MB offline bundle ceiling
    expect(totalBytes).toBeLessThan(15 * 1024 * 1024);
  });
});

describe("Config-driven multi-site architecture (loadSiteBundle)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("loads a synthetic second site (boudhanath) via loadSiteBundle with zero code changes", async () => {
    const syntheticSite: Record<string, unknown> = {
      "/sites/boudhanath/site.config.json": {
        siteId: "boudhanath",
        name: "Boudhanath Stupa",
        shortName: "Boudhanath",
        tagline: "Great Mandala Stupa & Kora Audio Walk",
        unescoYear: 1979,
        currency: "USD",
        passPriceUsd: 4.99,
        passTitle: "Boudhanath Audio Walk Pass",
        defaultCenter: [27.7215, 85.362],
        defaultZoom: 2,
        minZoom: 0,
        maxZoom: 3,
        maxNativeZoom: 3,
        mapSize: 256,
        geoBounds: { north: 27.7235, south: 27.7195, west: 85.3595, east: 85.3645 },
        tileUrlTemplate: "/sites/boudhanath/map-tiles/{z}/{x}/{y}.webp",
        tilesManifestUrl: "/sites/boudhanath/tiles-manifest.json",
        etiquetteRules: ["Always walk the kora clockwise around the stupa."],
        restrictedZones: [],
        aaratiTimingSummary: "Butter lamps are lit daily around dusk."
      },
      "/sites/boudhanath/stops.json": {
        siteId: "boudhanath",
        stops: [
          {
            id: "boudha-02",
            order: 2,
            title: "Tamang Gompa Balcony",
            modes: ["sightseeing", "worship"],
            isFree: false,
            coords: [27.7218, 85.3623],
            durationSec: 45,
            audioUrl: "/sites/boudhanath/audio/02-tamang-gompa.wav",
            etiquetteNote: "Remove shoes before entering the prayer hall.",
            restrictedForNonHindus: false,
            transcript: "Overlooking the great white dome...",
            highlights: ["Prayer wheels", "Gompa murals"]
          },
          {
            id: "boudha-01",
            order: 1,
            title: "Main Kora Gate",
            modes: ["sightseeing", "worship"],
            isFree: true,
            coords: [27.721, 85.3618],
            durationSec: 30,
            audioUrl: "/sites/boudhanath/audio/01-kora-gate.wav",
            etiquetteNote: "Keep clockwise flow on the kora path.",
            restrictedForNonHindus: false,
            transcript: "Welcome to Boudhanath...",
            highlights: ["All-seeing Buddha eyes"]
          }
        ]
      },
      "/sites/boudhanath/routes.json": {
        siteId: "boudhanath",
        routes: {
          sightseeing: {
            mode: "sightseeing",
            label: "Sightseeing",
            subtitle: "Outer kora & rooftop viewpoints",
            estimatedMinutes: 45,
            distanceKm: 0.9,
            stopIds: ["boudha-01", "boudha-02"],
            pathCoords: [
              [27.721, 85.3618],
              [27.7218, 85.3623]
            ]
          },
          worship: {
            mode: "worship",
            label: "Worship",
            subtitle: "Traditional clockwise kora",
            estimatedMinutes: 55,
            distanceKm: 1.0,
            stopIds: ["boudha-01", "boudha-02"],
            pathCoords: [
              [27.721, 85.3618],
              [27.7218, 85.3623]
            ]
          }
        }
      },
      "/sites/boudhanath/amenities.json": {
        siteId: "boudhanath",
        amenities: [
          {
            id: "boudha-water",
            category: "water",
            name: "Kora Drinking Water Station",
            coords: [27.7212, 85.3619],
            description: "Filtered refill station near the south gate."
          }
        ]
      },
      "/sites/boudhanath/tiles-manifest.json": {
        tiles: [{ url: "/sites/boudhanath/map-tiles/0/0/0.webp" }]
      }
    };

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url in syntheticSite) {
        return new Response(JSON.stringify(syntheticSite[url]), {
          status: 200,
          headers: { "Content-Type": "application/json" }
        });
      }
      return new Response("Not Found", { status: 404 });
    });

    vi.stubGlobal("fetch", fetchMock);

    const bundle = await loadSiteBundle("Boudhanath");
    expect(bundle.config.siteId).toBe("boudhanath");
    expect(bundle.config.name).toBe("Boudhanath Stupa");
    // Verifies loadSiteBundle sorts stops by order
    expect(bundle.stops.map((s) => s.id)).toEqual(["boudha-01", "boudha-02"]);
    expect(bundle.routes.sightseeing.stopIds).toEqual(["boudha-01", "boudha-02"]);
    expect(bundle.amenities).toHaveLength(1);
    expect(bundle.tileUrls).toEqual(["/sites/boudhanath/map-tiles/0/0/0.webp"]);
  });

  it("throws SiteNotFoundError for invalid site IDs or missing sites", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("Not Found", { status: 404 }))
    );

    await expect(loadSiteBundle("bad/id!")).rejects.toBeInstanceOf(SiteNotFoundError);
    await expect(loadSiteBundle("unknown-site")).rejects.toBeInstanceOf(SiteNotFoundError);
  });
});
