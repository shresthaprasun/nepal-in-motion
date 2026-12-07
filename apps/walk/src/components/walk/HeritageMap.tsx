import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type WheelEvent as ReactWheelEvent
} from "react";
import {
  resolveRouteNodes,
  snapPointToPolyline,
  type RouteNode,
  type Stop
} from "@nepal-invites/shared";
import { parseAndSanitizeSvg } from "../../lib/sanitizeSvg";
import { LockIcon } from "../icons";
import { renderHeritageIcon } from "./mapIconRegistry";
import { MapBaseCanvas } from "./map/MapBaseCanvas";
import {
  MapControlsAndDrawers,
  renderAmenityCategoryIcon,
  type ActiveMapDrawer
} from "./map/MapControlsAndDrawers";
import { clamp, clampCamera, coordsToUV } from "./map/mapMath";
import { MapEditorOverlays } from "./map/MapEditorOverlays";
import { MapRadialMenu } from "./map/MapRadialMenu";
import type {
  CameraState,
  HeritageMapProps,
  NodeDragState,
  RadialTarget
} from "./map/mapTypes";

export type { HeritageMapProps, RadialTarget };

function renderStopPinGlyph(stop: Stop) {
  return renderHeritageIcon(stop.icon, 16, stop.order);
}

const LONG_PRESS_MS = 380;

export function HeritageMap({
  config,
  stops,
  activeRoute,
  allRoutes,
  activeMode,
  amenities,
  activeAmenityCategories,
  focusRequest,
  selectedStopId,
  selectedAmenityId,
  playingStopId,
  isUnlocked,
  geoState,
  editorMode = false,
  editorTool = "select",
  itemsListOpen = false,
  onCloseItemsList,
  selectedRouteNodeIndex = null,
  selectedShapeId = null,
  selectedIconId = null,
  radialTarget = null,
  draftShapePoints = [],
  draftZonePoints = [],
  onChangeMode,
  onToggleAmenityCategory,
  onSelectStop,
  onSelectAmenity,
  onLocateMe,
  onRestrictedZoneClick,
  onMapClick,
  onRouteClick,
  onSelectRouteNode,
  onMoveRouteNode,
  onInsertRouteNode,
  onDeleteRouteNode,
  onMoveStop,
  onDeleteStop,
  onSelectShape,
  onCloseDraftShape,
  onMoveShapeVertex,
  onInsertShapeVertex,
  onToggleShapePolygonKind,
  onDeleteShape,
  onSelectIconStamp,
  onMoveIconStamp,
  onRotateIconStamp,
  onDeleteIconStamp,
  onDeleteRestrictedZone,
  onDeleteElevationPoint,
  onActivateRadial,
  onOpenDetailsForm
}: HeritageMapProps) {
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
    zoom: clamp(config.defaultZoom, config.minZoom, config.maxZoom)
  }));

  const [overlayVisible, setOverlayVisible] = useState<boolean>(
    () => Boolean(config.officialMapOverlay?.defaultVisible)
  );
  const [overlayOpacity, setOverlayOpacity] = useState<number>(
    () => config.officialMapOverlay?.defaultOpacity ?? 0.1
  );
  const [activeDrawer, setActiveDrawer] = useState<ActiveMapDrawer>("none");
  const [vectorMap, setVectorMap] = useState<{
    size: number;
    innerHtml: string;
  } | null>(null);

  useEffect(() => {
    setOverlayVisible(Boolean(config.officialMapOverlay?.defaultVisible));
    setOverlayOpacity(config.officialMapOverlay?.defaultOpacity ?? 0.1);
    setActiveDrawer("none");
  }, [
    config.siteId,
    config.officialMapOverlay?.defaultOpacity,
    config.officialMapOverlay?.defaultVisible
  ]);

  useEffect(() => {
    setActiveDrawer((prev) => {
      if (!editorMode && prev === "items") return "none";
      if (editorMode && (prev === "routes" || prev === "quickfind")) {
        return "none";
      }
      return prev;
    });
  }, [editorMode]);

  useEffect(() => {
    const url = config.vectorMapUrl;
    if (!url) {
      setVectorMap(null);
      return;
    }
    let cancelled = false;
    fetch(url)
      .then((res) => (res.ok ? res.text() : Promise.reject(new Error(`HTTP ${res.status}`))))
      .then((raw) => {
        if (cancelled) return;
        const sanitized = parseAndSanitizeSvg(raw);
        setVectorMap(sanitized);
      })
      .catch(() => {
        if (!cancelled) setVectorMap(null);
      });
    return () => {
      cancelled = true;
    };
  }, [config.vectorMapUrl]);

  useEffect(() => {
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
  }, [config.siteId]); // Reset camera when site changes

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
      const observer = new ResizeObserver(() => updateSize());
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

  const worldSize = config.mapSize * Math.pow(2, camera.zoom);
  const offsetX = viewport.width / 2 - camera.centerU * worldSize;
  const offsetY = viewport.height / 2 - camera.centerV * worldSize;

  const tileZ = Math.min(
    Math.max(Math.round(camera.zoom), config.minZoom),
    config.maxNativeZoom
  );
  const tileGridCount = Math.pow(2, tileZ);
  const tileRenderedSize = worldSize / tileGridCount;

  const visibleTiles = useMemo(() => {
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

    const list: Array<{ x: number; y: number; z: number; url: string }> = [];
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

  const nodeDragRef = useRef<NodeDragState | null>(null);

  const longPressTimerRef = useRef<number | null>(null);
  const clearLongPress = useCallback(() => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearLongPress, [clearLongPress]);

  const cancelNodeDrag = useCallback(
    (e: ReactPointerEvent<HTMLElement>) => {
      clearLongPress();
      if (nodeDragRef.current?.pointerId === e.pointerId) {
        nodeDragRef.current = null;
      }
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore
      }
    },
    [clearLongPress]
  );

  const startLongPress = useCallback(
    (onTrigger: () => void) => {
      clearLongPress();
      longPressTimerRef.current = window.setTimeout(() => {
        longPressTimerRef.current = null;
        onTrigger();
      }, LONG_PRESS_MS);
    },
    [clearLongPress]
  );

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
      if (target?.closest("button, input, label, [data-map-control], [data-route-hit], [data-shape-hit]")) return;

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

        if (wasClick && onMapClick && containerRef.current) {
          const rect = containerRef.current.getBoundingClientRect();
          const localX = e.clientX - rect.left;
          const localY = e.clientY - rect.top;
          const u = clamp((localX - offsetX) / worldSize, 0, 1);
          const v = clamp((localY - offsetY) / worldSize, 0, 1);
          const { north, south, west, east } = config.geoBounds;
          const lat = Number((north - v * (north - south)).toFixed(5));
          const lng = Number((west + u * (east - west)).toFixed(5));
          onMapClick([lat, lng]);
        }
      }
    },
    [config.geoBounds, offsetX, offsetY, onMapClick, worldSize]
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

  const pendingLocateRef = useRef(false);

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

  useEffect(() => {
    if (
      pendingLocateRef.current &&
      geoState.status === "in_bounds" &&
      geoState.coords
    ) {
      pendingLocateRef.current = false;
      centerOnUserCoords(geoState.coords);
    }
  }, [centerOnUserCoords, geoState.coords, geoState.status]);

  const handleLocateClick = useCallback(() => {
    pendingLocateRef.current = true;
    onLocateMe();
    if (geoState.status === "in_bounds" && geoState.coords) {
      pendingLocateRef.current = false;
      centerOnUserCoords(geoState.coords);
    }
  }, [centerOnUserCoords, geoState.coords, geoState.status, onLocateMe]);

  const resolvedRouteNodes: RouteNode[] = useMemo(
    () => resolveRouteNodes(activeRoute, stops),
    [activeRoute, stops]
  );

  const routeProjectedPoints = useMemo(
    () =>
      resolvedRouteNodes.map((node) => ({
        node,
        ...coordsToUV(node.coords, config)
      })),
    [resolvedRouteNodes, config]
  );

  const routePointsAttr = useMemo(() => {
    return routeProjectedPoints
      .map((pt) => `${pt.svgX.toFixed(2)},${pt.svgY.toFixed(2)}`)
      .join(" ");
  }, [routeProjectedPoints]);

  const routeDirectionArrows = useMemo(() => {
    if (!activeRoute.directed || routeProjectedPoints.length < 2) return [];
    const arrows: Array<{ u: number; v: number; angleDeg: number }> = [];
    for (let i = 0; i < routeProjectedPoints.length - 1; i += 1) {
      const a = routeProjectedPoints[i];
      const b = routeProjectedPoints[i + 1];
      const du = b.u - a.u;
      const dv = b.v - a.v;
      if (Math.hypot(du, dv) < 0.002) continue;
      arrows.push({
        u: (a.u + b.u) / 2,
        v: (a.v + b.v) / 2,
        angleDeg: (Math.atan2(dv, du) * 180) / Math.PI
      });
    }
    return arrows;
  }, [activeRoute.directed, routeProjectedPoints]);

  const routeMidpointInserts = useMemo(() => {
    if (!editorMode || editorTool !== "add_anchor" || routeProjectedPoints.length < 2) {
      return [];
    }
    const items: Array<{
      afterIndex: number;
      u: number;
      v: number;
      coords: [number, number];
    }> = [];
    for (let i = 0; i < routeProjectedPoints.length - 1; i += 1) {
      const a = routeProjectedPoints[i];
      const b = routeProjectedPoints[i + 1];
      const pxDist = Math.hypot((b.u - a.u) * worldSize, (b.v - a.v) * worldSize);
      if (pxDist < 26) continue;
      items.push({
        afterIndex: i,
        u: (a.u + b.u) / 2,
        v: (a.v + b.v) / 2,
        coords: [
          Number(((a.node.coords[0] + b.node.coords[0]) / 2).toFixed(5)),
          Number(((a.node.coords[1] + b.node.coords[1]) / 2).toFixed(5))
        ]
      });
    }
    return items;
  }, [editorMode, editorTool, routeProjectedPoints, worldSize]);

  const draftZoneProjected = useMemo(
    () => draftZonePoints.map((c) => coordsToUV(c, config)),
    [config, draftZonePoints]
  );

  const draftShapeProjected = useMemo(
    () => draftShapePoints.map((c) => coordsToUV(c, config)),
    [config, draftShapePoints]
  );

  const shapesProjected = useMemo(() => {
    return (config.shapes ?? []).map((shape) => {
      const pts = shape.points.map((c) => coordsToUV(c, config));
      const centroidU =
        pts.reduce((sum, p) => sum + p.u, 0) / Math.max(1, pts.length);
      const maxV = pts.reduce((m, p) => Math.max(m, p.v), 0);
      const centroidV = maxV;
      const pointsAttr = pts
        .map((p) => `${p.svgX.toFixed(2)},${p.svgY.toFixed(2)}`)
        .join(" ");
      return { shape, pts, pointsAttr, centroidU, centroidV };
    });
  }, [config]);

  const elevationProjected = useMemo(() => {
    const points = config.elevationPoints ?? [];
    const lngMeters =
      (config.geoBounds.east - config.geoBounds.west) *
      111320 *
      Math.cos((((config.geoBounds.north + config.geoBounds.south) / 2) * Math.PI) / 180);
    return points.map((ep) => {
      const pos = coordsToUV(ep.coords, config);
      const radiusSvg = Math.max(
        4,
        (ep.radiusMeters / Math.max(50, lngMeters)) * config.mapSize
      );
      return { ep, pos, radiusSvg };
    });
  }, [config]);

  const mapIconsProjected = useMemo(() => {
    return (config.mapIcons ?? []).map((stamp) => ({
      stamp,
      pos: coordsToUV(stamp.coords, config)
    }));
  }, [config]);

  const restrictedZonesProjected = useMemo(() => {
    return config.restrictedZones.map((zone) => {
      const pts = zone.polygon.map((c) => coordsToUV(c, config));
      const centroidU =
        pts.reduce((sum, p) => sum + p.u, 0) / Math.max(1, pts.length);
      const maxV = pts.reduce((m, p) => Math.max(m, p.v), 0);
      const centroidV = maxV;
      const pointsAttr = pts
        .map((p) => `${p.svgX.toFixed(2)},${p.svgY.toFixed(2)}`)
        .join(" ");
      return { zone, pointsAttr, centroidU, centroidV };
    });
  }, [config]);

  const visibleAmenities = useMemo(
    () => amenities.filter((a) => activeAmenityCategories.has(a.category)),
    [amenities, activeAmenityCategories]
  );

  const overlayRect = useMemo(() => {
    const overlay = config.officialMapOverlay;
    if (!overlay) return null;
    if (!overlay.bounds) {
      return { left: 0, top: 0, width: worldSize, height: worldSize };
    }
    const nw = coordsToUV([overlay.bounds.north, overlay.bounds.west], config);
    const se = coordsToUV([overlay.bounds.south, overlay.bounds.east], config);
    return {
      left: nw.u * worldSize,
      top: nw.v * worldSize,
      width: (se.u - nw.u) * worldSize,
      height: (se.v - nw.v) * worldSize
    };
  }, [config, worldSize]);

  const highlightBordersProjected = useMemo(() => {
    const borders = config.officialMapOverlay?.highlightBorders ?? [];
    return borders.map((border) => {
      const pointsAttr = border.polygon
        .map((c) => {
          const pt = coordsToUV(c, config);
          return `${pt.svgX.toFixed(2)},${pt.svgY.toFixed(2)}`;
        })
        .join(" ");
      return { border, pointsAttr };
    });
  }, [config]);

  const userLocationSnap = useMemo(() => {
    if (geoState.status !== "in_bounds" || !geoState.coords) return null;
    const snapped = snapPointToPolyline(
      geoState.coords,
      resolvedRouteNodes.map((n) => n.coords),
      45
    );
    return {
      ...coordsToUV(snapped.coords, config),
      snapped: snapped.snapped
    };
  }, [config, geoState.coords, geoState.status, resolvedRouteNodes]);

  const userLocationUV = userLocationSnap;

  const routeStrokeColor =
    activeRoute.mode === "worship" ? "#9E2A2B" : "#1F6E78";

  return (
    <div
      ref={containerRef}
      data-testid="heritage-map"
      className="heritage-map-container"
      role="region"
      aria-label={`${config.shortName} interactive heritage map`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onWheel={handleWheel}
      style={{
        cursor: isDragging
          ? "grabbing"
          : editorMode && editorTool !== "select"
            ? "crosshair"
            : "grab"
      }}
    >
      <MapBaseCanvas
        config={config}
        worldSize={worldSize}
        offsetX={offsetX}
        offsetY={offsetY}
        viewport={viewport}
        visibleTiles={visibleTiles}
        tileRenderedSize={tileRenderedSize}
        vectorMap={vectorMap}
        overlayRect={overlayRect}
        overlayVisible={overlayVisible}
        overlayOpacity={overlayOpacity}
      />

      {/* Transformed Interactive Overlay World (borders, routes, badges, pins, geolocation) */}
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: worldSize,
          height: worldSize,
          transform: `translate3d(${offsetX}px, ${offsetY}px, 0)`,
          willChange: "transform",
          zIndex: 4
        }}
      >

        {/* Vector Overlay: Highlighted Official Borders + Restricted Zones + Active Route Polyline */}
        <svg
          viewBox={`0 0 ${config.mapSize} ${config.mapSize}`}
          width="100%"
          height="100%"
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            overflow: "visible"
          }}
        >
          {elevationProjected.map(({ ep, pos, radiusSvg }) => (
            <g key={ep.id} data-testid={`elevation-contour-${ep.id}`}>
              <circle
                cx={pos.svgX}
                cy={pos.svgY}
                r={radiusSvg}
                fill="rgba(124, 156, 105, 0.14)"
                stroke="#6B8B5B"
                strokeWidth={1.2}
                strokeDasharray="6 4"
                vectorEffect="non-scaling-stroke"
              />
              <circle
                cx={pos.svgX}
                cy={pos.svgY}
                r={radiusSvg * 0.65}
                fill="rgba(124, 156, 105, 0.16)"
                stroke="#597A4E"
                strokeWidth={1.2}
                vectorEffect="non-scaling-stroke"
              />
              <circle
                cx={pos.svgX}
                cy={pos.svgY}
                r={radiusSvg * 0.32}
                fill="rgba(124, 156, 105, 0.22)"
                stroke="#46603D"
                strokeWidth={1.2}
                vectorEffect="non-scaling-stroke"
              />
            </g>
          ))}

          {highlightBordersProjected.map(({ border, pointsAttr }) => (
            <g key={border.id} data-testid={`map-highlight-border-${border.id}`}>
              <polygon
                points={pointsAttr}
                fill={border.dashed ? "rgba(92, 64, 51, 0.03)" : "rgba(123, 44, 191, 0.06)"}
                stroke="#ffffff"
                strokeOpacity={0.85}
                strokeWidth={(border.strokeWidth ?? 3) + 2.5}
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
              <polygon
                points={pointsAttr}
                fill="none"
                stroke={border.color}
                strokeWidth={border.strokeWidth ?? 3}
                strokeDasharray={border.dashed ? "8 5" : undefined}
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
            </g>
          ))}

          {restrictedZonesProjected.map(({ zone, pointsAttr }) => (
            <polygon
              key={zone.id}
              points={pointsAttr}
              fill="rgba(158, 42, 43, 0.14)"
              stroke="#9E2A2B"
              strokeWidth={2.5}
              strokeDasharray="6 4"
              vectorEffect="non-scaling-stroke"
            />
          ))}

          {/* User-Created Shapes: Open Line Strips, Transparent Borders (stroke-only click), Colored Zones (interior click) */}
          {shapesProjected.map(({ shape, pointsAttr }) => {
            const isSelected = selectedShapeId === shape.id;
            const sw = (shape.strokeWidth ?? 3) + (isSelected ? 1.5 : 0);
            const dash = shape.dashed ? "8 5" : undefined;

            if (shape.geometry === "linestrip") {
              const isRiver = shape.role === "river";
              return (
                <g key={shape.id} data-testid={`map-shape-${shape.id}`}>
                  <polyline
                    points={pointsAttr}
                    fill="none"
                    stroke={isRiver ? "#1E6873" : "#ffffff"}
                    strokeOpacity={isRiver ? 0.55 : 0.8}
                    strokeWidth={isRiver ? sw + 8 : sw + 2.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    vectorEffect="non-scaling-stroke"
                  />
                  <polyline
                    points={pointsAttr}
                    fill="none"
                    stroke={isRiver ? "#4CA4AF" : shape.color}
                    strokeWidth={isRiver ? sw + 2 : sw}
                    strokeDasharray={dash}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    vectorEffect="non-scaling-stroke"
                  />
                  <polyline
                    data-testid={`map-shape-hit-${shape.id}`}
                    data-shape-hit="true"
                    points={pointsAttr}
                    fill="none"
                    stroke="transparent"
                    strokeWidth={18}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    vectorEffect="non-scaling-stroke"
                    style={{
                      pointerEvents:
                        editorTool === "draw_polyline" || editorTool === "draw_polygon"
                          ? "none"
                          : "stroke",
                      cursor: "pointer"
                    }}
                    onPointerDown={
                      editorMode
                        ? (e) => {
                            e.stopPropagation();
                            const c = clientToGeoCoords(e.clientX, e.clientY);
                            if (c) {
                              startLongPress(() => {
                                const seg = snapPointToPolyline(c, shape.points, 5000);
                                onActivateRadial?.({
                                  kind: "shape_edge",
                                  shapeId: shape.id,
                                  afterIndex: Math.max(0, seg.segmentIndex),
                                  coords: c
                                });
                              });
                            }
                          }
                        : undefined
                    }
                    onPointerUp={clearLongPress}
                    onPointerCancel={clearLongPress}
                    onContextMenu={
                      editorMode
                        ? (e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            const c = clientToGeoCoords(e.clientX, e.clientY);
                            if (c) {
                              const seg = snapPointToPolyline(c, shape.points, 5000);
                              onActivateRadial?.({
                                kind: "shape_edge",
                                shapeId: shape.id,
                                afterIndex: Math.max(0, seg.segmentIndex),
                                coords: c
                              });
                            }
                          }
                        : undefined
                    }
                    onClick={(e) => {
                      e.stopPropagation();
                      clearLongPress();
                      onSelectShape?.(shape);
                    }}
                  />
                </g>
              );
            }

            const isBorder = shape.polygonKind === "border" || shape.role === "border";
            const isTemple = shape.role === "temple";
            return (
              <g key={shape.id} data-testid={`map-shape-${shape.id}`}>
                {isTemple ? (
                  <polygon
                    points={pointsAttr}
                    fill="rgba(66, 48, 32, 0.28)"
                    transform="translate(1.2, 1.4)"
                  />
                ) : null}
                <polygon
                  points={pointsAttr}
                  fill={isBorder ? "none" : shape.color}
                  fillOpacity={isBorder ? 0 : isSelected ? 0.36 : isTemple ? 0.42 : 0.22}
                  stroke="#ffffff"
                  strokeOpacity={0.8}
                  strokeWidth={sw + 2}
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                />
                <polygon
                  data-testid={`map-shape-hit-${shape.id}`}
                  data-shape-hit="true"
                  data-polygon-kind={isBorder ? "border" : "zone"}
                  points={pointsAttr}
                  fill={isBorder ? "none" : "transparent"}
                  stroke={shape.color}
                  strokeWidth={sw}
                  strokeDasharray={dash}
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                  style={{
                    pointerEvents:
                      editorTool === "draw_polyline" || editorTool === "draw_polygon"
                        ? "none"
                        : isBorder
                          ? "stroke"
                          : "all",
                    cursor: "pointer"
                  }}
                  onPointerDown={
                    editorMode
                      ? (e) => {
                          e.stopPropagation();
                          const c = clientToGeoCoords(e.clientX, e.clientY);
                          if (c) {
                            startLongPress(() => {
                              onActivateRadial?.({
                                kind: "shape",
                                id: shape.id,
                                coords: c
                              });
                            });
                          }
                        }
                      : undefined
                  }
                  onPointerUp={clearLongPress}
                  onPointerCancel={clearLongPress}
                  onContextMenu={
                    editorMode
                      ? (e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          const c = clientToGeoCoords(e.clientX, e.clientY);
                          if (c) {
                            onActivateRadial?.({
                              kind: "shape",
                              id: shape.id,
                              coords: c
                            });
                          }
                        }
                      : undefined
                  }
                  onClick={(e) => {
                    e.stopPropagation();
                    clearLongPress();
                    onSelectShape?.(shape);
                  }}
                />
                {isBorder ? (
                  <polygon
                    data-testid={`map-shape-edge-hit-${shape.id}`}
                    data-shape-hit="true"
                    points={pointsAttr}
                    fill="none"
                    stroke="transparent"
                    strokeWidth={18}
                    strokeLinejoin="round"
                    vectorEffect="non-scaling-stroke"
                    style={{
                      pointerEvents:
                        editorTool === "draw_polyline" || editorTool === "draw_polygon"
                          ? "none"
                          : "stroke",
                      cursor: "pointer"
                    }}
                    onPointerDown={
                      editorMode
                        ? (e) => {
                            e.stopPropagation();
                            const c = clientToGeoCoords(e.clientX, e.clientY);
                            if (c) {
                              startLongPress(() => {
                                const seg = snapPointToPolyline(
                                  c,
                                  [...shape.points, shape.points[0]],
                                  5000
                                );
                                onActivateRadial?.({
                                  kind: "shape_edge",
                                  shapeId: shape.id,
                                  afterIndex: Math.max(0, seg.segmentIndex),
                                  coords: c
                                });
                              });
                            }
                          }
                        : undefined
                    }
                    onPointerUp={clearLongPress}
                    onPointerCancel={clearLongPress}
                    onContextMenu={
                      editorMode
                        ? (e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            const c = clientToGeoCoords(e.clientX, e.clientY);
                            if (c) {
                              const seg = snapPointToPolyline(
                                c,
                                [...shape.points, shape.points[0]],
                                5000
                              );
                              onActivateRadial?.({
                                kind: "shape_edge",
                                shapeId: shape.id,
                                afterIndex: Math.max(0, seg.segmentIndex),
                                coords: c
                              });
                            }
                          }
                        : undefined
                    }
                    onClick={(e) => {
                      e.stopPropagation();
                      clearLongPress();
                      onSelectShape?.(shape);
                    }}
                  />
                ) : null}
              </g>
            );
          })}

          {/* Live Draft Line Strip while drawing */}
          {draftShapeProjected.length >= 2 ? (
            <polyline
              data-testid="editor-draft-shape-line"
              points={draftShapeProjected
                .map((p) => `${p.svgX.toFixed(2)},${p.svgY.toFixed(2)}`)
                .join(" ")}
              fill="none"
              stroke="#7B2CBF"
              strokeWidth={3}
              strokeDasharray="6 4"
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          ) : null}

          {routePointsAttr ? (
            <>
              <polyline
                points={routePointsAttr}
                fill="none"
                stroke="#ffffff"
                strokeOpacity={0.85}
                strokeWidth={7}
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
              <polyline
                points={routePointsAttr}
                fill="none"
                stroke={routeStrokeColor}
                strokeWidth={4}
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
              {editorMode ? (
                <polyline
                  data-testid="route-clickable-path"
                  data-route-hit="true"
                  points={routePointsAttr}
                  fill="none"
                  stroke="transparent"
                  strokeWidth={22}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                  style={{ pointerEvents: "stroke", cursor: "pointer" }}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    const c = clientToGeoCoords(e.clientX, e.clientY);
                    if (c) {
                      startLongPress(() => {
                        const seg = snapPointToPolyline(
                          c,
                          resolvedRouteNodes.map((n) => n.coords),
                          5000
                        );
                        onActivateRadial?.({
                          kind: "route_edge",
                          afterIndex: Math.max(0, seg.segmentIndex),
                          coords: c
                        });
                      });
                    }
                  }}
                  onPointerUp={clearLongPress}
                  onPointerCancel={clearLongPress}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    const c = clientToGeoCoords(e.clientX, e.clientY);
                    if (c) {
                      const seg = snapPointToPolyline(
                        c,
                        resolvedRouteNodes.map((n) => n.coords),
                        5000
                      );
                      onActivateRadial?.({
                        kind: "route_edge",
                        afterIndex: Math.max(0, seg.segmentIndex),
                        coords: c
                      });
                    }
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    clearLongPress();
                    onRouteClick?.();
                  }}
                />
              ) : null}
            </>
          ) : null}

          {draftZoneProjected.length >= 2 ? (
            <polygon
              data-testid="editor-draft-zone-polygon"
              points={draftZoneProjected
                .map((p) => `${p.svgX.toFixed(2)},${p.svgY.toFixed(2)}`)
                .join(" ")}
              fill="rgba(158, 42, 43, 0.22)"
              stroke="#9E2A2B"
              strokeWidth={2.5}
              strokeDasharray="4 4"
              vectorEffect="non-scaling-stroke"
            />
          ) : null}
        </svg>

        <MapEditorOverlays
          editorMode={editorMode}
          editorTool={editorTool}
          routeStrokeColor={routeStrokeColor}
          routeDirectionArrows={routeDirectionArrows}
          routeMidpointInserts={routeMidpointInserts}
          routeProjectedPoints={routeProjectedPoints}
          selectedRouteNodeIndex={selectedRouteNodeIndex}
          shapesProjected={shapesProjected}
          selectedShapeId={selectedShapeId}
          draftShapeProjected={draftShapeProjected}
          draftZoneProjected={draftZoneProjected}
          nodeDragRef={nodeDragRef}
          clientToGeoCoords={clientToGeoCoords}
          startLongPress={startLongPress}
          clearLongPress={clearLongPress}
          cancelNodeDrag={cancelNodeDrag}
          onInsertRouteNode={onInsertRouteNode}
          onSelectRouteNode={onSelectRouteNode}
          onMoveRouteNode={onMoveRouteNode}
          onSelectShape={onSelectShape}
          onCloseDraftShape={onCloseDraftShape}
          onMoveShapeVertex={onMoveShapeVertex}
          onActivateRadial={onActivateRadial}
        />

        {/* Restricted Sanctum Floating Badge */}
        {restrictedZonesProjected.map(({ zone, centroidU, centroidV }) => (
          <button
            key={`badge-${zone.id}`}
            type="button"
            data-testid="restricted-zone-badge"
            onPointerDown={
              editorMode
                ? (e) => {
                    e.stopPropagation();
                    startLongPress(() => {
                      onActivateRadial?.({
                        kind: "restricted_zone",
                        id: zone.id,
                        coords: zone.polygon[0] ?? config.defaultCenter
                      });
                    });
                  }
                : undefined
            }
            onPointerUp={clearLongPress}
            onPointerCancel={clearLongPress}
            onContextMenu={
              editorMode
                ? (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onActivateRadial?.({
                      kind: "restricted_zone",
                      id: zone.id,
                      coords: zone.polygon[0] ?? config.defaultCenter
                    });
                  }
                : undefined
            }
            onClick={() => {
              clearLongPress();
              onRestrictedZoneClick?.(zone);
            }}
            title={zone.description}
            style={{
              position: "absolute",
              left: `${centroidU * 100}%`,
              top: `${centroidV * 100}%`,
              transform: "translate(-50%, 6px)",
              zIndex: 5,
              backgroundColor: "rgba(158, 42, 43, 0.92)",
              color: "#ffffff",
              border: "1.5px solid #ffffff",
              borderRadius: "9999px",
              padding: "2px 8px",
              fontSize: "0.64rem",
              fontWeight: 700,
              whiteSpace: "nowrap",
              boxShadow: "0 2px 6px rgba(30,27,24,0.28)",
              minHeight: "22px"
            }}
          >
            {zone.badgeText}
          </button>
        ))}

        {/* Amenity Pins */}
        {visibleAmenities.map((amenity) => {
          const pos = coordsToUV(amenity.coords, config);
          const isSelected = selectedAmenityId === amenity.id;
          const isPartner = Boolean(amenity.isPartnerRecommended);
          return (
            <button
              key={amenity.id}
              type="button"
              data-testid={`amenity-pin-${amenity.id}`}
              onClick={() => onSelectAmenity(amenity)}
              aria-label={`${amenity.name}${isPartner ? " (Recommended)" : ""}`}
              aria-pressed={isSelected}
              style={{
                position: "absolute",
                left: `${pos.u * 100}%`,
                top: `${pos.v * 100}%`,
                transform: "translate(-50%, -50%)",
                zIndex: isSelected ? 15 : 8,
                minWidth: "44px",
                minHeight: "44px",
                padding: 0,
                border: "none",
                background: "transparent",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center"
              }}
            >
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: "30px",
                  height: "30px",
                  borderRadius: "9999px",
                  backgroundColor: isPartner ? "#d98a16" : "#1f6e78",
                  color: "#ffffff",
                  border: isSelected
                    ? "2.5px solid #1e1b18"
                    : "2px solid #ffffff",
                  boxShadow: "0 2px 6px rgba(30,27,24,0.3)"
                }}
              >
                {renderAmenityCategoryIcon(amenity.category)}
              </span>
              {isPartner ? (
                <span
                  style={{
                    marginTop: "2px",
                    padding: "1px 5px",
                    borderRadius: "9999px",
                    backgroundColor: "#fdf3e1",
                    color: "#8f5705",
                    border: "1px solid #d98a16",
                    fontSize: "0.625rem",
                    fontWeight: 700,
                    lineHeight: 1.2,
                    whiteSpace: "nowrap"
                  }}
                >
                  Recommended
                </span>
              ) : null}
            </button>
          );
        })}

        {/* Stop Pins */}
        {stops.map((stop) => {
          const pos = coordsToUV(stop.coords, config);
          const isSelected = selectedStopId === stop.id;
          const isPlaying = playingStopId === stop.id;
          const isLocked = !stop.isFree && !isUnlocked;
          const pinBg = isSelected || isPlaying
            ? activeRoute.mode === "worship"
              ? "#9e2a2b"
              : "#1f6e78"
            : isLocked
              ? "#5e564d"
              : "#1e1b18";

          return (
            <button
              key={stop.id}
              type="button"
              data-testid={`stop-pin-${stop.id}`}
              onPointerDown={
                editorMode
                  ? (e) => {
                      e.stopPropagation();
                      e.currentTarget.setPointerCapture(e.pointerId);
                      nodeDragRef.current = {
                        kind: "stop",
                        stopId: stop.id,
                        pointerId: e.pointerId,
                        startX: e.clientX,
                        startY: e.clientY,
                        moved: false,
                        longPressed: false
                      };
                      startLongPress(() => {
                        if (nodeDragRef.current && !nodeDragRef.current.moved) {
                          nodeDragRef.current.longPressed = true;
                          onActivateRadial?.({
                            kind: "stop",
                            id: stop.id,
                            coords: stop.coords
                          });
                        }
                      });
                    }
                  : undefined
              }
              onPointerMove={
                editorMode
                  ? (e) => {
                      const nd = nodeDragRef.current;
                      if (!nd || nd.kind !== "stop" || nd.stopId !== stop.id || nd.pointerId !== e.pointerId) return;
                      if (Math.hypot(e.clientX - nd.startX, e.clientY - nd.startY) > 4) {
                        nd.moved = true;
                        clearLongPress();
                      }
                      if (nd.moved) {
                        const nextCoords = clientToGeoCoords(e.clientX, e.clientY);
                        if (nextCoords) {
                          onMoveStop?.(stop.id, nextCoords);
                        }
                      }
                    }
                  : undefined
              }
              onPointerUp={
                editorMode
                  ? (e) => {
                      clearLongPress();
                      const nd = nodeDragRef.current;
                      if (!nd || nd.kind !== "stop" || nd.stopId !== stop.id || nd.pointerId !== e.pointerId) return;
                      const wasClick = !nd.moved && !nd.longPressed;
                      nodeDragRef.current = null;
                      try {
                        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                          e.currentTarget.releasePointerCapture(e.pointerId);
                        }
                      } catch {
                        // Ignore
                      }
                      if (wasClick) {
                        if (editorTool === "add_anchor") {
                          const linkedIdx = resolvedRouteNodes.findIndex(
                            (n) => n.type === "spot" && n.stopId === stop.id
                          );
                          if (linkedIdx >= 0) {
                            onSelectRouteNode?.(linkedIdx);
                            return;
                          }
                        }
                        onSelectStop(stop);
                      }
                    }
                  : undefined
              }
              onPointerCancel={editorMode ? cancelNodeDrag : undefined}
              onContextMenu={
                editorMode
                  ? (e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      onActivateRadial?.({
                        kind: "stop",
                        id: stop.id,
                        coords: stop.coords
                      });
                    }
                  : undefined
              }
              onClick={!editorMode ? () => onSelectStop(stop) : undefined}
              aria-label={`Stop ${stop.order}: ${stop.title}${
                isLocked ? " (Locked)" : ""
              }${stop.restrictedForNonHindus ? " (Hindus Only)" : ""}`}
              aria-pressed={isSelected}
              style={{
                position: "absolute",
                left: `${pos.u * 100}%`,
                top: `${pos.v * 100}%`,
                transform: "translate(-50%, -50%)",
                zIndex: isSelected ? 18 : isPlaying ? 16 : 12,
                minWidth: "44px",
                minHeight: "44px",
                padding: 0,
                border: "none",
                background: "transparent",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: editorMode ? "move" : "pointer"
              }}
            >
              <span
                style={{
                  position: "relative",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: isSelected ? "36px" : "32px",
                  height: isSelected ? "36px" : "32px",
                  borderRadius: "9999px",
                  backgroundColor: pinBg,
                  color: "#ffffff",
                  fontSize: "0.85rem",
                  fontWeight: 800,
                  border: isSelected
                    ? "3px solid #d98a16"
                    : "2px solid #ffffff",
                  boxShadow: "0 3px 10px rgba(30,27,24,0.34)",
                  transition: "transform 120ms ease"
                }}
              >
                {renderStopPinGlyph(stop)}
                {stop.icon && stop.icon !== "number" ? (
                  <span
                    aria-hidden="true"
                    style={{
                      position: "absolute",
                      top: "-5px",
                      left: "-5px",
                      minWidth: "15px",
                      height: "15px",
                      padding: "0 3px",
                      borderRadius: "9999px",
                      backgroundColor: "#1e1b18",
                      color: "#ffffff",
                      fontSize: "0.5625rem",
                      fontWeight: 800,
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      border: "1px solid #ffffff"
                    }}
                  >
                    {stop.order}
                  </span>
                ) : null}
                {isLocked ? (
                  <span
                    aria-hidden="true"
                    style={{
                      position: "absolute",
                      top: "-5px",
                      right: "-5px",
                      width: "16px",
                      height: "16px",
                      borderRadius: "9999px",
                      backgroundColor: "#d98a16",
                      color: "#ffffff",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      border: "1.5px solid #ffffff"
                    }}
                  >
                    <LockIcon size={10} />
                  </span>
                ) : null}
                {stop.restrictedForNonHindus ? (
                  <span
                    aria-hidden="true"
                    title="Hindus Only Inner Sanctum"
                    style={{
                      position: "absolute",
                      bottom: "-5px",
                      left: "-5px",
                      padding: "0 4px",
                      height: "14px",
                      borderRadius: "9999px",
                      backgroundColor: "#9e2a2b",
                      color: "#ffffff",
                      fontSize: "0.5625rem",
                      fontWeight: 800,
                      lineHeight: "12px",
                      border: "1px solid #ffffff"
                    }}
                  >
                    H
                  </span>
                ) : null}
              </span>
            </button>
          );
        })}

        {/* Placed Map Icon Stamps (Trees, Temples, Bridges, etc. — movable, rotatable, deletable) */}
        {mapIconsProjected.map(({ stamp, pos }) => {
          const isSelected = selectedIconId === stamp.id;
          return (
            <button
              key={stamp.id}
              type="button"
              data-testid={`map-icon-stamp-${stamp.id}`}
              aria-label={`${stamp.label} (${stamp.icon})`}
              aria-pressed={isSelected}
              onPointerDown={
                editorMode
                  ? (e) => {
                      e.stopPropagation();
                      e.currentTarget.setPointerCapture(e.pointerId);
                      nodeDragRef.current = {
                        kind: "icon_stamp",
                        iconId: stamp.id,
                        pointerId: e.pointerId,
                        startX: e.clientX,
                        startY: e.clientY,
                        moved: false,
                        longPressed: false
                      };
                      startLongPress(() => {
                        if (nodeDragRef.current && !nodeDragRef.current.moved) {
                          nodeDragRef.current.longPressed = true;
                          onSelectIconStamp?.(stamp);
                          onActivateRadial?.({
                            kind: "icon",
                            id: stamp.id,
                            coords: stamp.coords
                          });
                        }
                      });
                    }
                  : undefined
              }
              onPointerMove={
                editorMode
                  ? (e) => {
                      const nd = nodeDragRef.current;
                      if (
                        !nd ||
                        nd.kind !== "icon_stamp" ||
                        nd.iconId !== stamp.id ||
                        nd.pointerId !== e.pointerId
                      ) {
                        return;
                      }
                      if (Math.hypot(e.clientX - nd.startX, e.clientY - nd.startY) > 4) {
                        nd.moved = true;
                        clearLongPress();
                      }
                      if (nd.moved) {
                        const nextCoords = clientToGeoCoords(e.clientX, e.clientY);
                        if (nextCoords) {
                          onMoveIconStamp?.(stamp.id, nextCoords);
                        }
                      }
                    }
                  : undefined
              }
              onPointerUp={
                editorMode
                  ? (e) => {
                      clearLongPress();
                      const nd = nodeDragRef.current;
                      if (
                        !nd ||
                        nd.kind !== "icon_stamp" ||
                        nd.iconId !== stamp.id ||
                        nd.pointerId !== e.pointerId
                      ) {
                        return;
                      }
                      const wasClick = !nd.moved && !nd.longPressed;
                      nodeDragRef.current = null;
                      try {
                        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                          e.currentTarget.releasePointerCapture(e.pointerId);
                        }
                      } catch {
                        // Ignore
                      }
                      if (wasClick) {
                        onSelectIconStamp?.(stamp);
                      }
                    }
                  : undefined
              }
              onPointerCancel={editorMode ? cancelNodeDrag : undefined}
              onContextMenu={
                editorMode
                  ? (e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      onSelectIconStamp?.(stamp);
                      onActivateRadial?.({
                        kind: "icon",
                        id: stamp.id,
                        coords: stamp.coords
                      });
                    }
                  : undefined
              }
              style={{
                position: "absolute",
                left: `${pos.u * 100}%`,
                top: `${pos.v * 100}%`,
                transform: `translate(-50%, -50%) rotate(${stamp.rotationDeg}deg) scale(${stamp.scale ?? 1})`,
                zIndex: isSelected ? 17 : 10,
                width: "36px",
                height: "36px",
                borderRadius: "9999px",
                backgroundColor: stamp.color ?? "#2E7D32",
                color: "#ffffff",
                border: isSelected ? "3px solid #D98A16" : "2px solid #ffffff",
                boxShadow: "0 2px 8px rgba(30,27,24,0.3)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: 0,
                cursor: editorMode ? "move" : "default"
              }}
            >
              {renderHeritageIcon(stamp.icon, 18)}
            </button>
          );
        })}

        {/* Long-Press Floating Radial Menu */}
        {editorMode && radialTarget ? (
          <MapRadialMenu
            config={config}
            stops={stops}
            resolvedRouteNodes={resolvedRouteNodes}
            radialTarget={radialTarget}
            onActivateRadial={onActivateRadial}
            onOpenDetailsForm={onOpenDetailsForm}
            onRotateIconStamp={onRotateIconStamp}
            onDeleteIconStamp={onDeleteIconStamp}
            onDeleteStop={onDeleteStop}
            onDeleteRouteNode={onDeleteRouteNode}
            onInsertRouteNode={onInsertRouteNode}
            onInsertShapeVertex={onInsertShapeVertex}
            onToggleShapePolygonKind={onToggleShapePolygonKind}
            onDeleteShape={onDeleteShape}
            onDeleteRestrictedZone={onDeleteRestrictedZone}
          />
        ) : null}

        {/* User Geolocation Pulsing Dot */}
        {userLocationUV ? (
          <div
            data-testid="user-location-dot"
            aria-label="Your current location"
            style={{
              position: "absolute",
              left: `${userLocationUV.u * 100}%`,
              top: `${userLocationUV.v * 100}%`,
              transform: "translate(-50%, -50%)",
              zIndex: 20,
              pointerEvents: "none",
              width: "22px",
              height: "22px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center"
            }}
          >
            <span
              style={{
                position: "absolute",
                width: "22px",
                height: "22px",
                borderRadius: "9999px",
                backgroundColor: "rgba(29, 110, 242, 0.28)",
                border: "1.5px solid rgba(29, 110, 242, 0.5)"
              }}
            />
            <span
              style={{
                position: "relative",
                width: "12px",
                height: "12px",
                borderRadius: "9999px",
                backgroundColor: "var(--color-geo-blue)",
                border: "2.5px solid #ffffff",
                boxShadow: "0 1px 4px rgba(0,0,0,0.35)"
              }}
            />
          </div>
        ) : null}
      </div>

      <MapControlsAndDrawers
        config={config}
        stops={stops}
        activeRoute={activeRoute}
        allRoutes={allRoutes}
        activeMode={activeMode}
        amenities={amenities}
        activeAmenityCategories={activeAmenityCategories}
        resolvedRouteNodes={resolvedRouteNodes}
        editorMode={editorMode}
        zoom={camera.zoom}
        overlayVisible={overlayVisible}
        overlayOpacity={overlayOpacity}
        activeDrawer={activeDrawer}
        itemsListOpen={itemsListOpen}
        onCloseItemsList={onCloseItemsList}
        onSetActiveDrawer={setActiveDrawer}
        onZoomBy={zoomBy}
        onResetView={resetView}
        onLocateClick={handleLocateClick}
        onSetOverlayVisible={setOverlayVisible}
        onSetOverlayOpacity={setOverlayOpacity}
        onChangeMode={onChangeMode}
        onToggleAmenityCategory={onToggleAmenityCategory}
        onCenterOnCoords={centerOnUserCoords}
        onRouteClick={onRouteClick}
        onDeleteRouteNode={onDeleteRouteNode}
        onSelectShape={onSelectShape}
        onDeleteShape={onDeleteShape}
        onSelectIconStamp={onSelectIconStamp}
        onDeleteIconStamp={onDeleteIconStamp}
        onDeleteRestrictedZone={onDeleteRestrictedZone}
        onDeleteElevationPoint={onDeleteElevationPoint}
        onActivateRadial={onActivateRadial}
        onOpenDetailsForm={onOpenDetailsForm}
      />
    </div>
  );
}
