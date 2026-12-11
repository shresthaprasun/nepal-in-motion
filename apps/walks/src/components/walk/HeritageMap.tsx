import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent
} from "react";
import {
  resolveRouteNodes,
  snapPointToPolyline,
  type RouteNode
} from "@nepal-in-motion/shared";
import { parseAndSanitizeSvg } from "../../lib/sanitizeSvg";
import { MapBaseCanvas } from "./map/MapBaseCanvas";
import {
  MapControlsAndDrawers,
  type ActiveMapDrawer
} from "./map/MapControlsAndDrawers";
import {
  computeZoomLabelAttenuation,
  coordsToUV
} from "./map/mapMath";
import { useMapCamera } from "./map/useMapCamera";
import { MapEditorOverlays } from "./map/MapEditorOverlays";
import { MapPinsLayer } from "./map/MapPinsLayer";
import { MapRadialMenu } from "./map/MapRadialMenu";
import type {
  HeritageMapProps,
  NodeDragState,
  RadialTarget
} from "./map/mapTypes";

export type { HeritageMapProps, RadialTarget };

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
  const {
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
  } = useMapCamera({
    config,
    focusRequest,
    onMapClick
  });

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
    void config.siteId;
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

  const labelAttenuation = useMemo(
    () => computeZoomLabelAttenuation(camera.zoom),
    [camera.zoom]
  );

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

  const pendingLocateRef = useRef(false);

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
        vectorLabelOpacity={labelAttenuation.vectorLabelOpacity}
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
        </svg>

        <MapEditorOverlays
          editorMode={editorMode}
          editorTool={editorTool}
          labelAttenuation={labelAttenuation}
          routeStrokeColor={routeStrokeColor}
          routeDirectionArrows={routeDirectionArrows}
          routeMidpointInserts={routeMidpointInserts}
          routeProjectedPoints={routeProjectedPoints}
          selectedRouteNodeIndex={selectedRouteNodeIndex}
          shapesProjected={shapesProjected}
          selectedShapeId={selectedShapeId}
          draftShapeProjected={draftShapeProjected}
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
              transform: `translate(-50%, 6px) scale(${labelAttenuation.zoneBadgeScale})`,
              opacity: labelAttenuation.zoneBadgeOpacity,
              pointerEvents:
                labelAttenuation.zoneBadgeOpacity <= 0.05 ? "none" : "auto",
              transition: "opacity 160ms ease, transform 160ms ease",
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

        <MapPinsLayer
          config={config}
          stops={stops}
          activeRoute={activeRoute}
          visibleAmenities={visibleAmenities}
          mapIconsProjected={mapIconsProjected}
          resolvedRouteNodes={resolvedRouteNodes}
          selectedStopId={selectedStopId}
          selectedAmenityId={selectedAmenityId}
          selectedIconId={selectedIconId}
          playingStopId={playingStopId}
          isUnlocked={isUnlocked}
          editorMode={editorMode}
          editorTool={editorTool}
          labelAttenuation={labelAttenuation}
          nodeDragRef={nodeDragRef}
          clientToGeoCoords={clientToGeoCoords}
          startLongPress={startLongPress}
          clearLongPress={clearLongPress}
          cancelNodeDrag={cancelNodeDrag}
          onSelectStop={onSelectStop}
          onSelectAmenity={onSelectAmenity}
          onSelectRouteNode={onSelectRouteNode}
          onMoveStop={onMoveStop}
          onSelectIconStamp={onSelectIconStamp}
          onMoveIconStamp={onMoveIconStamp}
          onActivateRadial={onActivateRadial}
        />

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
