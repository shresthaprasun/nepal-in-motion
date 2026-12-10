import { isWithinGeoBounds, type GeoBounds } from "@nepal-in-motion/shared";

export type GeoStatus =
  | "watching"
  | "in_bounds"
  | "away"
  | "denied"
  | "unsupported";

export interface GeoState {
  status: GeoStatus;
  coords: [number, number] | null;
  accuracyMeters: number | null;
}

function positionToGeoState(
  pos: GeolocationPosition,
  bounds: GeoBounds
): GeoState {
  const coords: [number, number] = [pos.coords.latitude, pos.coords.longitude];
  const inBounds = isWithinGeoBounds(coords, bounds);
  return {
    status: inBounds ? "in_bounds" : "away",
    coords,
    accuracyMeters: Number.isFinite(pos.coords.accuracy)
      ? pos.coords.accuracy
      : null
  };
}

function errorToGeoState(err: GeolocationPositionError): GeoState {
  return {
    status: err.code === 1 ? "denied" : "away",
    coords: null,
    accuracyMeters: null
  };
}

export function watchSitePosition(
  bounds: GeoBounds,
  onUpdate: (state: GeoState) => void
): () => void {
  if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
    onUpdate({ status: "unsupported", coords: null, accuracyMeters: null });
    return () => {};
  }

  onUpdate({ status: "watching", coords: null, accuracyMeters: null });

  const watchId = navigator.geolocation.watchPosition(
    (pos) => onUpdate(positionToGeoState(pos, bounds)),
    (err) => onUpdate(errorToGeoState(err)),
    {
      enableHighAccuracy: true,
      maximumAge: 10000,
      timeout: 10000
    }
  );

  return () => {
    try {
      navigator.geolocation.clearWatch(watchId);
    } catch {
      // Ignore cleanup errors
    }
  };
}

export function requestCurrentPosition(bounds: GeoBounds): Promise<GeoState> {
  if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
    return Promise.resolve({
      status: "unsupported",
      coords: null,
      accuracyMeters: null
    });
  }

  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve(positionToGeoState(pos, bounds)),
      (err) => resolve(errorToGeoState(err)),
      {
        enableHighAccuracy: true,
        maximumAge: 10000,
        timeout: 10000
      }
    );
  });
}
