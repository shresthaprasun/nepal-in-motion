import { geoToMapLatLng, type SiteConfig } from "@nepal-invites/shared";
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

export function clampCamera(
  cam: CameraState,
  viewportW: number,
  viewportH: number,
  config: SiteConfig
): CameraState {
  const zoom = clamp(cam.zoom, config.minZoom, config.maxZoom);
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
