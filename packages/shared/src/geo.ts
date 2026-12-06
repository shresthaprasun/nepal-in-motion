import type { GeoBounds, RouteDefinition, RouteNode, Stop } from "./types.js";

const EARTH_RADIUS_METERS = 6371000;

/**
 * Projects geographic `[lat, lng]` coordinates into Leaflet `CRS.Simple` `[lat, lng]`
 * coordinates where the top-left corner (`north`, `west`) maps to `[0, 0]` and the
 * bottom-right corner (`south`, `east`) maps to `[-mapSize, mapSize]`.
 */
export function geoToMapLatLng(
  coords: [number, number],
  bounds: GeoBounds,
  mapSize = 256
): [number, number] {
  const [lat, lng] = coords;
  const lngSpan = bounds.east - bounds.west;
  const latSpan = bounds.north - bounds.south;

  if (
    !Number.isFinite(lngSpan) ||
    !Number.isFinite(latSpan) ||
    lngSpan <= 0 ||
    latSpan <= 0
  ) {
    throw new RangeError("GeoBounds must have finite, positive north-south and east-west spans");
  }

  const u = (lng - bounds.west) / lngSpan;
  const v = (bounds.north - lat) / latSpan;

  const mapLat = v === 0 ? 0 : -v * mapSize;
  const mapLng = u === 0 ? 0 : u * mapSize;

  return [mapLat, mapLng];
}

/**
 * Checks whether `[lat, lng]` lies inclusively inside the given `GeoBounds`.
 */
export function isWithinGeoBounds(
  coords: [number, number],
  bounds: GeoBounds
): boolean {
  const [lat, lng] = coords;
  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    !Number.isFinite(bounds.north) ||
    !Number.isFinite(bounds.south) ||
    !Number.isFinite(bounds.west) ||
    !Number.isFinite(bounds.east)
  ) {
    return false;
  }

  return (
    lat >= bounds.south &&
    lat <= bounds.north &&
    lng >= bounds.west &&
    lng <= bounds.east
  );
}

/**
 * Computes great-circle distance in meters between two `[lat, lng]` coordinates
 * using the Haversine formula.
 */
export function haversineMeters(
  a: [number, number],
  b: [number, number]
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const [lat1, lng1] = a;
  const [lat2, lng2] = b;

  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const sinHalfLat = Math.sin(dLat / 2);
  const sinHalfLng = Math.sin(dLng / 2);

  const h =
    sinHalfLat * sinHalfLat +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * sinHalfLng * sinHalfLng;

  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  return EARTH_RADIUS_METERS * c;
}

/**
 * Resolves a route into an ordered array of `RouteNode`s.
 * - If `route.nodes` exists, every `"spot"` node's coordinates are synced live
 *   from its attached `Stop` so moving a spot automatically moves the route.
 * - Otherwise, derives nodes from `route.pathCoords`, attaching points within
 *   `attachToleranceMeters` of a route stop as `"spot"` nodes and remaining
 *   points as `"waypoint"` (turn/break) nodes.
 */
export function resolveRouteNodes(
  route: RouteDefinition,
  stops: Stop[],
  attachToleranceMeters = 18
): RouteNode[] {
  const stopById = new Map<string, Stop>();
  for (const stop of stops) {
    stopById.set(stop.id, stop);
  }

  if (route.nodes && route.nodes.length > 0) {
    return route.nodes.map((node) => {
      if (node.type === "spot" && node.stopId) {
        const linked = stopById.get(node.stopId);
        if (linked) {
          return { ...node, coords: [linked.coords[0], linked.coords[1]] };
        }
      }
      return { ...node, coords: [node.coords[0], node.coords[1]] };
    });
  }

  const routeStops = route.stopIds
    .map((id) => stopById.get(id))
    .filter((s): s is Stop => Boolean(s));
  const usedStopIds = new Set<string>();

  return route.pathCoords.map((pt, idx) => {
    let bestStop: Stop | null = null;
    let bestDist = attachToleranceMeters;
    for (const stop of routeStops) {
      if (usedStopIds.has(stop.id)) continue;
      const d = haversineMeters(pt, stop.coords);
      if (d <= bestDist) {
        bestDist = d;
        bestStop = stop;
      }
    }
    if (bestStop) {
      usedStopIds.add(bestStop.id);
      return {
        id: `node-spot-${bestStop.id}`,
        type: "spot" as const,
        stopId: bestStop.id,
        coords: [bestStop.coords[0], bestStop.coords[1]]
      };
    }
    return {
      id: `node-wp-${idx}`,
      type: "waypoint" as const,
      coords: [pt[0], pt[1]]
    };
  });
}

/**
 * Returns the live `[lat, lng][]` polyline for a route, honoring spot-attached nodes.
 */
export function resolveRouteCoords(
  route: RouteDefinition,
  stops: Stop[]
): [number, number][] {
  return resolveRouteNodes(route, stops).map((n) => n.coords);
}

export interface SnapResult {
  coords: [number, number];
  snapped: boolean;
  distanceMeters: number;
  segmentIndex: number;
}

/**
 * Snaps a user's `[lat, lng]` position to the closest point on a route polyline
 * when within `maxSnapMeters`. Uses local equirectangular projection scaled by
 * `cos(lat)` for accurate short-distance metric projection.
 */
export function snapPointToPolyline(
  point: [number, number],
  polyline: [number, number][],
  maxSnapMeters = 45
): SnapResult {
  if (polyline.length === 0) {
    return { coords: point, snapped: false, distanceMeters: Infinity, segmentIndex: -1 };
  }
  if (polyline.length === 1) {
    const dist = haversineMeters(point, polyline[0]);
    return dist <= maxSnapMeters
      ? { coords: [polyline[0][0], polyline[0][1]], snapped: true, distanceMeters: dist, segmentIndex: 0 }
      : { coords: point, snapped: false, distanceMeters: dist, segmentIndex: 0 };
  }

  const refLatRad = (point[0] * Math.PI) / 180;
  const metersPerDegLat = 111132;
  const metersPerDegLng = 111320 * Math.cos(refLatRad);

  const toXY = (c: [number, number]): [number, number] => [
    (c[1] - point[1]) * metersPerDegLng,
    (c[0] - point[0]) * metersPerDegLat
  ];

  let bestDist = Infinity;
  let bestCoords: [number, number] = point;
  let bestSeg = 0;

  for (let i = 0; i < polyline.length - 1; i += 1) {
    const a = polyline[i];
    const b = polyline[i + 1];
    const [ax, ay] = toXY(a);
    const [bx, by] = toXY(b);
    const dx = bx - ax;
    const dy = by - ay;
    const lenSq = dx * dx + dy * dy;

    let t = 0;
    if (lenSq > 1e-9) {
      t = Math.max(0, Math.min(1, (-ax * dx - ay * dy) / lenSq));
    }

    const projX = ax + t * dx;
    const projY = ay + t * dy;
    const dist = Math.hypot(projX, projY);

    if (dist < bestDist) {
      bestDist = dist;
      bestSeg = i;
      bestCoords = [
        Number((a[0] + t * (b[0] - a[0])).toFixed(6)),
        Number((a[1] + t * (b[1] - a[1])).toFixed(6))
      ];
    }
  }

  if (bestDist <= maxSnapMeters) {
    return {
      coords: bestCoords,
      snapped: true,
      distanceMeters: bestDist,
      segmentIndex: bestSeg
    };
  }

  return {
    coords: point,
    snapped: false,
    distanceMeters: bestDist,
    segmentIndex: bestSeg
  };
}
