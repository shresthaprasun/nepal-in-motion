import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type WheelEvent as ReactWheelEvent
} from "react";
import type { SiteConfig } from "@nepal-in-motion/shared";
import type { VisibleTile } from "./MapBaseCanvas";
import {
  clamp,
  clampCamera,
  coordsToUV,
  getEffectiveMaxZoom
} from "./mapMath";
import type { CameraState } from "./mapTypes";

export interface UseMapCameraOptions {
  config: SiteConfig;
  focusRequest?: { coords: [number, number]; seq: number } | null;
  onMapClick?: (coords: [number, number]) => void;
}

export function useMapCamera({
  config,
  focusRequest,
  onMapClick
}: UseMapCameraOptions) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [viewport, setViewport] = useState<{ width: number; height: number }>({
    width: 375,
    height: 460
  });

  const defaultUV = useMemo(
    () => coordsToUV(config.defaultCenter, config),
    [config]
  );

  const [camera, setCamera] = useState<CameraState>(() => ({
    centerU: defaultUV.u,
    centerV: defaultUV.v,
    zoom: clamp(config.defaultZoom, config.minZoom, getEffectiveMaxZoom(config))
  }));

  const lastResetSiteIdRef = useRef(config.siteId);

  useEffect(() => {
    if (lastResetSiteIdRef.current === config.siteId) return;
    lastResetSiteIdRef.current = config.siteId;
    setCamera(
      clampCamera(
        {
          centerU: defaultUV.u,
          centerV: defaultUV.v,
          zoom: config.defaultZoom
        },
        viewport.width,
        viewport.height,
        config
      )
    );
  }, [config, defaultUV.u, defaultUV.v, viewport.height, viewport.width]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setViewport({ width: rect.width, height: rect.height });
        setCamera((prev) => clampCamera(prev, rect.width, rect.height, config));
      }
    };

    updateSize();

    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(updateSize);
      observer.observe(el);
      return () => observer.disconnect();
    }

    window.addEventListener("resize", updateSize);
    return () => window.removeEventListener("resize", updateSize);
  }, [config]);

  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startU: number;
    startV: number;
    moved: boolean;
  } | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const worldSize = config.mapSize * 2 ** camera.zoom;
  const offsetX = viewport.width / 2 - camera.centerU * worldSize;
  const offsetY = viewport.height / 2 - camera.centerV * worldSize;

  const tileZ = Math.min(
    Math.max(Math.round(camera.zoom), config.minZoom),
    config.maxNativeZoom
  );
  const tileGridCount = 2 ** tileZ;
  const tileRenderedSize = worldSize / tileGridCount;

  const visibleTiles: VisibleTile[] = useMemo(() => {
    if (!config.tileUrlTemplate) return [];
    const minTileX = clamp(
      Math.floor(-offsetX / tileRenderedSize),
      0,
      tileGridCount - 1
    );
    const maxTileX = clamp(
      Math.floor((viewport.width - offsetX) / tileRenderedSize),
      0,
      tileGridCount - 1
    );
    const minTileY = clamp(
      Math.floor(-offsetY / tileRenderedSize),
      0,
      tileGridCount - 1
    );
    const maxTileY = clamp(
      Math.floor((viewport.height - offsetY) / tileRenderedSize),
      0,
      tileGridCount - 1
    );

    const list: VisibleTile[] = [];
    for (let x = minTileX; x <= maxTileX; x += 1) {
      for (let y = minTileY; y <= maxTileY; y += 1) {
        const url = config.tileUrlTemplate
          .replace("{z}", String(tileZ))
          .replace("{x}", String(x))
          .replace("{y}", String(y));
        list.push({ x, y, z: tileZ, url });
      }
    }
    return list;
  }, [
    config.tileUrlTemplate,
    offsetX,
    offsetY,
    tileGridCount,
    tileRenderedSize,
    tileZ,
    viewport.height,
    viewport.width
  ]);

  const clientToGeoCoords = useCallback(
    (clientX: number, clientY: number): [number, number] | null => {
      if (!containerRef.current) return null;
      const rect = containerRef.current.getBoundingClientRect();
      const localX = clientX - rect.left;
      const localY = clientY - rect.top;
      const u = clamp((localX - offsetX) / worldSize, 0, 1);
      const v = clamp((localY - offsetY) / worldSize, 0, 1);
      const { north, south, west, east } = config.geoBounds;
      const lat = Number((north - v * (north - south)).toFixed(5));
      const lng = Number((west + u * (east - west)).toFixed(5));
      return [lat, lng];
    },
    [config.geoBounds, offsetX, offsetY, worldSize]
  );

  const handlePointerDown = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      const target = e.target as HTMLElement | null;
      if (
        target?.closest(
          "button, input, label, [data-map-control], [data-route-hit], [data-shape-hit]"
        )
      ) {
        return;
      }

      e.currentTarget.setPointerCapture(e.pointerId);
      dragRef.current = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        startU: camera.centerU,
        startV: camera.centerV,
        moved: false
      };
      setIsDragging(true);
    },
    [camera.centerU, camera.centerV]
  );

  const handlePointerMove = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== e.pointerId) return;
      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
      if (Math.hypot(dx, dy) > 5) {
        drag.moved = true;
      }
      setCamera((prev) =>
        clampCamera(
          {
            ...prev,
            centerU: drag.startU - dx / worldSize,
            centerV: drag.startV - dy / worldSize
          },
          viewport.width,
          viewport.height,
          config
        )
      );
    },
    [config, viewport.height, viewport.width, worldSize]
  );

  const handlePointerEnd = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      const drag = dragRef.current;
      if (drag && drag.pointerId === e.pointerId) {
        const wasClick = !drag.moved && e.type === "pointerup";
        dragRef.current = null;
        setIsDragging(false);
        try {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
          }
        } catch {
          // Ignore pointer capture errors
        }

        if (wasClick && onMapClick) {
          const coords = clientToGeoCoords(e.clientX, e.clientY);
          if (coords) onMapClick(coords);
        }
      }
    },
    [clientToGeoCoords, onMapClick]
  );

  const handleWheel = useCallback(
    (e: ReactWheelEvent<HTMLDivElement>) => {
      const delta = e.deltaY < 0 ? 0.35 : -0.35;
      setCamera((prev) =>
        clampCamera(
          { ...prev, zoom: prev.zoom + delta },
          viewport.width,
          viewport.height,
          config
        )
      );
    },
    [config, viewport.height, viewport.width]
  );

  const zoomBy = useCallback(
    (delta: number) => {
      setCamera((prev) =>
        clampCamera(
          { ...prev, zoom: prev.zoom + delta },
          viewport.width,
          viewport.height,
          config
        )
      );
    },
    [config, viewport.height, viewport.width]
  );

  const resetView = useCallback(() => {
    setCamera(
      clampCamera(
        {
          centerU: defaultUV.u,
          centerV: defaultUV.v,
          zoom: config.defaultZoom
        },
        viewport.width,
        viewport.height,
        config
      )
    );
  }, [config, defaultUV.u, defaultUV.v, viewport.height, viewport.width]);

  const centerOnUserCoords = useCallback(
    (coords: [number, number]) => {
      const pos = coordsToUV(coords, config);
      setCamera((prev) =>
        clampCamera(
          {
            centerU: pos.u,
            centerV: pos.v,
            zoom: Math.max(prev.zoom, 2.5)
          },
          viewport.width,
          viewport.height,
          config
        )
      );
    },
    [config, viewport.height, viewport.width]
  );

  useEffect(() => {
    if (focusRequest) {
      centerOnUserCoords(focusRequest.coords);
    }
  }, [centerOnUserCoords, focusRequest]);

  return {
    containerRef,
    viewport,
    camera,
    worldSize,
    offsetX,
    offsetY,
    tileRenderedSize,
    visibleTiles,
    isDragging,
    clientToGeoCoords,
    handlePointerDown,
    handlePointerMove,
    handlePointerEnd,
    handleWheel,
    zoomBy,
    resetView,
    centerOnUserCoords
  };
}
