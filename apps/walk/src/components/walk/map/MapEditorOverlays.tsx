import type { MutableRefObject, PointerEvent as ReactPointerEvent } from "react";
import type { MapShape, RouteNode } from "@nepal-invites/shared";
import type { EditorTool } from "../EditorPanel";
import { renderHeritageIcon } from "../mapIconRegistry";
import type { NodeDragState, RadialTarget } from "./mapTypes";

export interface ProjectedRoutePoint {
  node: RouteNode;
  u: number;
  v: number;
  svgX: number;
  svgY: number;
}

export interface ProjectedShapeEntry {
  shape: MapShape;
  pts: Array<{ u: number; v: number; svgX: number; svgY: number }>;
  centroidU: number;
  centroidV: number;
}

export interface MapEditorOverlaysProps {
  editorMode: boolean;
  editorTool: EditorTool;
  routeStrokeColor: string;
  routeDirectionArrows: Array<{ u: number; v: number; angleDeg: number }>;
  routeMidpointInserts: Array<{
    afterIndex: number;
    u: number;
    v: number;
    coords: [number, number];
  }>;
  routeProjectedPoints: ProjectedRoutePoint[];
  selectedRouteNodeIndex: number | null;
  shapesProjected: ProjectedShapeEntry[];
  selectedShapeId: string | null;
  draftShapeProjected: Array<{ u: number; v: number }>;
  draftZoneProjected: Array<{ u: number; v: number }>;
  nodeDragRef: MutableRefObject<NodeDragState | null>;
  clientToGeoCoords: (
    clientX: number,
    clientY: number
  ) => [number, number] | null;
  startLongPress: (onTrigger: () => void) => void;
  clearLongPress: () => void;
  cancelNodeDrag: (e: ReactPointerEvent<HTMLElement>) => void;
  onInsertRouteNode?: (afterIndex: number, coords: [number, number]) => void;
  onSelectRouteNode?: (index: number | null) => void;
  onMoveRouteNode?: (index: number, coords: [number, number]) => void;
  onSelectShape?: (shape: MapShape) => void;
  onCloseDraftShape?: () => void;
  onMoveShapeVertex?: (
    shapeId: string,
    vertexIndex: number,
    coords: [number, number]
  ) => void;
  onActivateRadial?: (target: RadialTarget | null) => void;
}

export function MapEditorOverlays({
  editorMode,
  editorTool,
  routeStrokeColor,
  routeDirectionArrows,
  routeMidpointInserts,
  routeProjectedPoints,
  selectedRouteNodeIndex,
  shapesProjected,
  selectedShapeId,
  draftShapeProjected,
  draftZoneProjected,
  nodeDragRef,
  clientToGeoCoords,
  startLongPress,
  clearLongPress,
  cancelNodeDrag,
  onInsertRouteNode,
  onSelectRouteNode,
  onMoveRouteNode,
  onSelectShape,
  onCloseDraftShape,
  onMoveShapeVertex,
  onActivateRadial
}: MapEditorOverlaysProps) {
  return (
    <>
      {/* Directional Route Arrows (when route.directed === true) */}
      {routeDirectionArrows.map((arrow, idx) => (
        <div
          key={`dir-arrow-${idx}`}
          data-testid="route-direction-arrow"
          aria-hidden="true"
          style={{
            position: "absolute",
            left: `${arrow.u * 100}%`,
            top: `${arrow.v * 100}%`,
            transform: `translate(-50%, -50%) rotate(${arrow.angleDeg}deg)`,
            zIndex: 6,
            pointerEvents: "none",
            width: "16px",
            height: "16px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center"
          }}
        >
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
            <polygon
              points="2,2 12,7 2,12 5,7"
              fill={routeStrokeColor}
              stroke="#ffffff"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      ))}

      {/* Midpoint '+' Handles to Insert New Turn/Break Nodes Between Existing Route Nodes */}
      {routeMidpointInserts.map((mid) => (
        <button
          key={`route-ins-${mid.afterIndex}`}
          type="button"
          data-testid={`route-insert-after-${mid.afterIndex}`}
          title="Insert turn node here"
          aria-label={`Insert route node after point ${mid.afterIndex + 1}`}
          onClick={(e) => {
            e.stopPropagation();
            onInsertRouteNode?.(mid.afterIndex, mid.coords);
          }}
          style={{
            position: "absolute",
            left: `${mid.u * 100}%`,
            top: `${mid.v * 100}%`,
            transform: "translate(-50%, -50%)",
            zIndex: 13,
            width: "20px",
            height: "20px",
            borderRadius: "9999px",
            backgroundColor: "rgba(31, 110, 120, 0.92)",
            color: "#ffffff",
            border: "1.5px solid #ffffff",
            padding: 0,
            fontSize: "0.75rem",
            fontWeight: 800,
            lineHeight: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: "0 1px 4px rgba(0,0,0,0.28)"
          }}
        >
          +
        </button>
      ))}

      {/* Editable Popped-Out Route Nodes (Draggable Waypoints + Spot-Attached Indicators) */}
      {editorMode && editorTool === "add_anchor"
        ? routeProjectedPoints.map((pt, idx) => {
            const isSelectedNode = selectedRouteNodeIndex === idx;
            const isSpotNode = pt.node.type === "spot";
            if (isSpotNode) {
              return (
                <div
                  key={pt.node.id}
                  data-testid={`route-node-spot-${idx}`}
                  aria-hidden="true"
                  style={{
                    position: "absolute",
                    left: `${pt.u * 100}%`,
                    top: `${pt.v * 100}%`,
                    transform: "translate(-50%, -50%)",
                    zIndex: 11,
                    width: "44px",
                    height: "44px",
                    borderRadius: "9999px",
                    border: isSelectedNode
                      ? "3px solid #d98a16"
                      : `2px dashed ${routeStrokeColor}`,
                    backgroundColor: isSelectedNode
                      ? "rgba(217, 138, 22, 0.16)"
                      : "transparent",
                    pointerEvents: "none"
                  }}
                />
              );
            }

            return (
              <button
                key={pt.node.id}
                type="button"
                data-testid={`route-waypoint-${idx}`}
                title={`Turn node #${idx + 1} (drag to move, click to select)`}
                aria-label={`Route turn node ${idx + 1}`}
                aria-pressed={isSelectedNode}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  nodeDragRef.current = {
                    kind: "waypoint",
                    index: idx,
                    pointerId: e.pointerId,
                    startX: e.clientX,
                    startY: e.clientY,
                    moved: false,
                    longPressed: false
                  };
                  startLongPress(() => {
                    if (nodeDragRef.current && !nodeDragRef.current.moved) {
                      nodeDragRef.current.longPressed = true;
                      onSelectRouteNode?.(idx);
                      onActivateRadial?.({
                        kind: "route_node",
                        index: idx,
                        coords: pt.node.coords
                      });
                    }
                  });
                }}
                onPointerMove={(e) => {
                  const nd = nodeDragRef.current;
                  if (
                    !nd ||
                    nd.kind !== "waypoint" ||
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
                      onMoveRouteNode?.(idx, nextCoords);
                    }
                  }
                }}
                onPointerUp={(e) => {
                  clearLongPress();
                  const nd = nodeDragRef.current;
                  if (
                    !nd ||
                    nd.kind !== "waypoint" ||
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
                    onSelectRouteNode?.(idx);
                  }
                }}
                onPointerCancel={cancelNodeDrag}
                onContextMenu={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onSelectRouteNode?.(idx);
                  onActivateRadial?.({
                    kind: "route_node",
                    index: idx,
                    coords: pt.node.coords
                  });
                }}
                style={{
                  position: "absolute",
                  left: `${pt.u * 100}%`,
                  top: `${pt.v * 100}%`,
                  transform: "translate(-50%, -50%)",
                  zIndex: isSelectedNode ? 19 : 15,
                  width: "30px",
                  height: "30px",
                  border: "none",
                  background: "transparent",
                  padding: 0,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "move"
                }}
              >
                <span
                  style={{
                    width: isSelectedNode ? "20px" : "16px",
                    height: isSelectedNode ? "20px" : "16px",
                    borderRadius: "9999px",
                    backgroundColor: isSelectedNode ? "#d98a16" : "#ffffff",
                    border: `2.5px solid ${isSelectedNode ? "#ffffff" : routeStrokeColor}`,
                    boxShadow: "0 2px 6px rgba(0,0,0,0.35)"
                  }}
                />
              </button>
            );
          })
        : null}

      {/* Shape Icon / Label Badges (rendered at centroid when shape has an icon) */}
      {shapesProjected.map(({ shape, centroidU, centroidV }) => {
        if (!shape.icon) return null;
        const isBorder =
          shape.geometry === "polygon" && shape.polygonKind === "border";
        return (
          <button
            key={`shape-icon-${shape.id}`}
            type="button"
            data-testid={`map-shape-icon-${shape.id}`}
            onClick={(e) => {
              e.stopPropagation();
              onSelectShape?.(shape);
            }}
            title={shape.label}
            style={{
              position: "absolute",
              left: `${centroidU * 100}%`,
              top: `${centroidV * 100}%`,
              transform: "translate(-50%, -50%)",
              zIndex: 7,
              display: "inline-flex",
              alignItems: "center",
              gap: "5px",
              padding: "4px 9px",
              borderRadius: "9999px",
              backgroundColor: isBorder
                ? "rgba(255, 253, 249, 0.94)"
                : shape.color,
              color: isBorder ? shape.color : "#ffffff",
              border: `1.5px solid ${isBorder ? shape.color : "#ffffff"}`,
              fontSize: "0.7rem",
              fontWeight: 700,
              whiteSpace: "nowrap",
              boxShadow: "0 2px 8px rgba(30,27,24,0.25)",
              pointerEvents: isBorder ? "none" : "auto"
            }}
          >
            {renderHeritageIcon(shape.icon, 16)}
            <span>{shape.label}</span>
          </button>
        );
      })}

      {/* Draft Shape Vertices (click first point when >= 3 points to close into polygon!) */}
      {editorMode && draftShapeProjected.length > 0
        ? draftShapeProjected.map((pt, idx) => {
            const canCloseHere = idx === 0 && draftShapeProjected.length >= 3;
            if (canCloseHere) {
              return (
                <button
                  key="draft-shape-close-pt"
                  type="button"
                  data-testid="draft-shape-close-first-point"
                  title="Click to close line strip into a polygon"
                  aria-label="Close line strip into polygon"
                  onClick={(e) => {
                    e.stopPropagation();
                    onCloseDraftShape?.();
                  }}
                  style={{
                    position: "absolute",
                    left: `${pt.u * 100}%`,
                    top: `${pt.v * 100}%`,
                    transform: "translate(-50%, -50%)",
                    zIndex: 18,
                    width: "26px",
                    height: "26px",
                    borderRadius: "9999px",
                    backgroundColor: "#2E7D32",
                    color: "#ffffff",
                    border: "3px solid #ffffff",
                    boxShadow: "0 0 0 4px rgba(46, 125, 50, 0.35)",
                    padding: 0,
                    fontSize: "0.65rem",
                    fontWeight: 800,
                    cursor: "pointer"
                  }}
                >
                  ●
                </button>
              );
            }
            return (
              <span
                key={`draft-shape-pt-${idx}`}
                aria-hidden="true"
                style={{
                  position: "absolute",
                  left: `${pt.u * 100}%`,
                  top: `${pt.v * 100}%`,
                  transform: "translate(-50%, -50%)",
                  zIndex: 16,
                  width: "12px",
                  height: "12px",
                  borderRadius: "9999px",
                  backgroundColor: "#7B2CBF",
                  border: "2px solid #ffffff",
                  pointerEvents: "none"
                }}
              />
            );
          })
        : null}

      {/* Draggable Vertex Handles for Selected Shape in Editor Mode */}
      {editorMode && selectedShapeId
        ? shapesProjected
            .filter((s) => s.shape.id === selectedShapeId)
            .flatMap(({ shape, pts }) =>
              pts.map((pt, vIdx) => (
                <button
                  key={`shape-v-${shape.id}-${vIdx}`}
                  type="button"
                  data-testid={`shape-vertex-${vIdx}`}
                  title={`Drag vertex #${vIdx + 1}`}
                  aria-label={`Drag shape vertex ${vIdx + 1}`}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    e.currentTarget.setPointerCapture(e.pointerId);
                    nodeDragRef.current = {
                      kind: "shape_vertex",
                      shapeId: shape.id,
                      index: vIdx,
                      pointerId: e.pointerId,
                      startX: e.clientX,
                      startY: e.clientY,
                      moved: false
                    };
                  }}
                  onPointerMove={(e) => {
                    const nd = nodeDragRef.current;
                    if (
                      !nd ||
                      nd.kind !== "shape_vertex" ||
                      nd.shapeId !== shape.id ||
                      nd.index !== vIdx ||
                      nd.pointerId !== e.pointerId
                    ) {
                      return;
                    }
                    if (Math.hypot(e.clientX - nd.startX, e.clientY - nd.startY) > 3) {
                      nd.moved = true;
                    }
                    if (nd.moved) {
                      const nextCoords = clientToGeoCoords(e.clientX, e.clientY);
                      if (nextCoords) {
                        onMoveShapeVertex?.(shape.id, vIdx, nextCoords);
                      }
                    }
                  }}
                  onPointerUp={(e) => {
                    const nd = nodeDragRef.current;
                    if (
                      !nd ||
                      nd.kind !== "shape_vertex" ||
                      nd.pointerId !== e.pointerId
                    ) {
                      return;
                    }
                    nodeDragRef.current = null;
                    try {
                      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                        e.currentTarget.releasePointerCapture(e.pointerId);
                      }
                    } catch {
                      // Ignore
                    }
                  }}
                  onPointerCancel={cancelNodeDrag}
                  style={{
                    position: "absolute",
                    left: `${pt.u * 100}%`,
                    top: `${pt.v * 100}%`,
                    transform: "translate(-50%, -50%)",
                    zIndex: 17,
                    width: "24px",
                    height: "24px",
                    border: "none",
                    background: "transparent",
                    padding: 0,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "move"
                  }}
                >
                  <span
                    style={{
                      width: "14px",
                      height: "14px",
                      borderRadius: "4px",
                      backgroundColor: "#ffffff",
                      border: `2.5px solid ${shape.color}`,
                      boxShadow: "0 1px 4px rgba(0,0,0,0.3)"
                    }}
                  />
                </button>
              ))
            )
        : null}

      {/* Draft Restricted Zone Corner Dots */}
      {editorMode && draftZoneProjected.length > 0
        ? draftZoneProjected.map((pt, idx) => (
            <span
              key={`draft-zone-pt-${idx}`}
              aria-hidden="true"
              style={{
                position: "absolute",
                left: `${pt.u * 100}%`,
                top: `${pt.v * 100}%`,
                transform: "translate(-50%, -50%)",
                zIndex: 16,
                width: "12px",
                height: "12px",
                borderRadius: "9999px",
                backgroundColor: "#9E2A2B",
                border: "2px solid #ffffff",
                pointerEvents: "none"
              }}
            />
          ))
        : null}
    </>
  );
}
