import { geoToMapLatLng, type SiteConfig } from "@nepal-in-motion/shared";
import type { CameraState } from "./mapTypes";

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function coordsToUV(
  coords: [number, number],
  config: SiteConfig
): { u: number; v: number; svgX: number; svgY: number } {
  const [mapLat, mapLng] = geoToMapLatLng(
    coords,
    config.geoBounds,
    config.mapSize
  );
  const svgX = mapLng;
  const svgY = -mapLat;
  return {
    u: svgX / config.mapSize,
    v: svgY / config.mapSize,
    svgX,
    svgY
  };
}

export const FINEST_MAX_ZOOM = 9;

export function getEffectiveMaxZoom(config: SiteConfig): number {
  return Math.max(config.maxZoom, FINEST_MAX_ZOOM);
}

export interface ZoomLabelAttenuation {
  /** Opacity for base vector SVG <text> labels (fades at very low & very high zoom) */
  vectorLabelOpacity: number;
  /** Opacity for restricted zone badges and shape/border labels */
  zoneBadgeOpacity: number;
  /** Scale factor for zone/shape label pills */
  zoneBadgeScale: number;
  /** Opacity for amenity "Recommended" badges */
  partnerBadgeOpacity: number;
  /** Opacity for fine-detail stop titles and icon stamp labels (revealed on zoom-in) */
  detailLabelOpacity: number;
}

function smoothRamp(value: number, edge0: number, edge1: number): number {
  if (edge1 === edge0) return value >= edge1 ? 1 : 0;
  return clamp((value - edge0) / (edge1 - edge0), 0, 1);
}

export function computeZoomLabelAttenuation(zoom: number): ZoomLabelAttenuation {
  // Base vector SVG labels: hidden when zoomed way out, full at mid-zoom,
  // smoothly attenuated at finest detail zoom so giant area titles don't block micro-detail.
  const vectorFadeIn = smoothRamp(zoom, 0.9, 2.0);
  const vectorFadeOut = 1 - smoothRamp(zoom, 4.8, 8.5) * 0.84;
  const vectorLabelOpacity = Number(
    clamp(vectorFadeIn * vectorFadeOut, 0, 1).toFixed(3)
  );

  // Restricted zone & shape/border badges: hidden at overview zoom, full at mid-zoom,
  // gently attenuated at extreme zoom so fine geometry stays clear.
  const zoneFadeIn = smoothRamp(zoom, 1.2, 2.2);
  const zoneFadeOut = 1 - smoothRamp(zoom, 6.2, 9.0) * 0.45;
  const zoneBadgeOpacity = Number(
    clamp(zoneFadeIn * zoneFadeOut, 0, 1).toFixed(3)
  );

  const zoneBadgeScale = Number(
    (zoom <= 3.5
      ? 0.8 + smoothRamp(zoom, 1.2, 3.5) * 0.2
      : 1.0 - smoothRamp(zoom, 5.5, 9.0) * 0.12
    ).toFixed(3)
  );

  // Partner "Recommended" amenity tags
  const partnerFadeIn = smoothRamp(zoom, 1.8, 2.8);
  const partnerFadeOut = 1 - smoothRamp(zoom, 6.5, 9.0) * 0.35;
  const partnerBadgeOpacity = Number(
    clamp(partnerFadeIn * partnerFadeOut, 0, 1).toFixed(3)
  );

  // Fine-detail captions (stop titles & icon labels): appear as user zooms into detail
  const detailLabelOpacity = Number(
    (smoothRamp(zoom, 3.6, 4.8) * 0.95).toFixed(3)
  );

  return {
    vectorLabelOpacity,
    zoneBadgeOpacity,
    zoneBadgeScale,
    partnerBadgeOpacity,
    detailLabelOpacity
  };
}

export function clampCamera(
  cam: CameraState,
  viewportW: number,
  viewportH: number,
  config: SiteConfig
): CameraState {
  const zoom = clamp(cam.zoom, config.minZoom, getEffectiveMaxZoom(config));
  const worldSize = config.mapSize * Math.pow(2, zoom);
  const halfVisU = viewportW > 0 ? viewportW / 2 / worldSize : 0.25;
  const halfVisV = viewportH > 0 ? viewportH / 2 / worldSize : 0.25;

  const centerU =
    halfVisU >= 0.5 ? 0.5 : clamp(cam.centerU, halfVisU, 1 - halfVisU);
  const centerV =
    halfVisV >= 0.5 ? 0.5 : clamp(cam.centerV, halfVisV, 1 - halfVisV);

  return { centerU, centerV, zoom };
}

export function computeCoordsCentroid(
  points: [number, number][],
  fallback: [number, number]
): [number, number] {
  if (points.length === 0) return fallback;
  const lat = points.reduce((sum, p) => sum + p[0], 0) / points.length;
  const lng = points.reduce((sum, p) => sum + p[1], 0) / points.length;
  return [lat, lng];
}
