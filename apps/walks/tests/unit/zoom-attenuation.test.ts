import { describe, expect, it } from "vitest";
import type { SiteConfig } from "@nepal-in-motion/shared";
import {
  clampCamera,
  computeZoomLabelAttenuation,
  FINEST_MAX_ZOOM,
  getEffectiveMaxZoom
} from "../../src/components/walk/map/mapMath";

const mockConfig: SiteConfig = {
  siteId: "pashupati",
  name: "Pashupatinath",
  shortName: "Pashupati",
  tagline: "Test",
  currency: "USD",
  passPriceUsd: 4.99,
  passTitle: "Pass",
  defaultCenter: [27.71065, 85.35035],
  defaultZoom: 3,
  minZoom: 0,
  maxZoom: 5,
  maxNativeZoom: 3,
  mapSize: 256,
  geoBounds: {
    north: 27.72715,
    south: 27.69565,
    west: 85.33185,
    east: 85.36744
  },
  tileUrlTemplate: "/sites/pashupati/map-tiles/{z}/{x}/{y}.webp",
  tilesManifestUrl: "/sites/pashupati/tiles-manifest.json",
  etiquetteRules: [],
  restrictedZones: [],
  aaratiTimingSummary: "6 PM"
};

describe("finest zoom & zoom-based label attenuation", () => {
  it("elevates effective maxZoom to FINEST_MAX_ZOOM (9) even for legacy configs", () => {
    expect(FINEST_MAX_ZOOM).toBe(9);
    expect(getEffectiveMaxZoom(mockConfig)).toBe(9);
    expect(getEffectiveMaxZoom({ ...mockConfig, maxZoom: 11 })).toBe(11);

    const fine = clampCamera(
      { centerU: 0.5, centerV: 0.5, zoom: 9 },
      800,
      600,
      mockConfig
    );
    expect(fine.zoom).toBe(9);

    const clamped = clampCamera(
      { centerU: 0.5, centerV: 0.5, zoom: 14 },
      800,
      600,
      mockConfig
    );
    expect(clamped.zoom).toBe(9);
  });

  it("hides cluttered labels when zoomed out to overview", () => {
    const low = computeZoomLabelAttenuation(0.5);
    expect(low.vectorLabelOpacity).toBe(0);
    expect(low.zoneBadgeOpacity).toBe(0);
    expect(low.partnerBadgeOpacity).toBe(0);
    expect(low.detailLabelOpacity).toBe(0);
  });

  it("shows primary map and zone labels clearly at mid-zoom without crowding fine captions", () => {
    const mid = computeZoomLabelAttenuation(3.0);
    expect(mid.vectorLabelOpacity).toBe(1);
    expect(mid.zoneBadgeOpacity).toBe(1);
    expect(mid.partnerBadgeOpacity).toBe(1);
    expect(mid.detailLabelOpacity).toBe(0);
  });

  it("attenuates oversized base vector labels and reveals fine-detail captions at finest zoom", () => {
    const fine = computeZoomLabelAttenuation(9.0);
    expect(fine.vectorLabelOpacity).toBeLessThanOrEqual(0.2);
    expect(fine.vectorLabelOpacity).toBeGreaterThan(0);
    expect(fine.zoneBadgeOpacity).toBeLessThan(0.7);
    expect(fine.zoneBadgeScale).toBeLessThan(1);
    expect(fine.detailLabelOpacity).toBeGreaterThanOrEqual(0.9);
  });
});
