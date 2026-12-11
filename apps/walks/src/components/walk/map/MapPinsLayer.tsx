import type { MutableRefObject, PointerEvent as ReactPointerEvent } from "react";
import type {
  Amenity,
  MapIconStamp,
  RouteNode,
  SiteConfig,
  Stop
} from "@nepal-in-motion/shared";
import { LockIcon } from "../../icons";
import { renderHeritageIcon } from "../mapIconRegistry";
import { renderAmenityCategoryIcon } from "./MapControlsAndDrawers";
import {
  type ZoomLabelAttenuation,
  coordsToUV
} from "./mapMath";
import type {
  HeritageMapProps,
  NodeDragState,
  RadialTarget
} from "./mapTypes";

function renderStopPinGlyph(stop: Stop) {
  return renderHeritageIcon(stop.icon, 16, stop.order);
}

export interface MapPinsLayerProps {
  config: SiteConfig;
  stops: Stop[];
  activeRoute: HeritageMapProps["activeRoute"];
  visibleAmenities: Amenity[];
  mapIconsProjected: Array<{ stamp: MapIconStamp; pos: { u: number; v: number } }>;
  resolvedRouteNodes: RouteNode[];
  selectedStopId: string | null;
  selectedAmenityId: string | null;
  selectedIconId: string | null;
  playingStopId: string | null;
  isUnlocked: boolean;
  editorMode: boolean;
  editorTool: HeritageMapProps["editorTool"];
  labelAttenuation: ZoomLabelAttenuation;
  nodeDragRef: MutableRefObject<NodeDragState | null>;
  clientToGeoCoords: (clientX: number, clientY: number) => [number, number] | null;
  startLongPress: (cb: () => void) => void;
  clearLongPress: () => void;
  cancelNodeDrag: (e: ReactPointerEvent<HTMLElement>) => void;
  onSelectStop: (stop: Stop) => void;
  onSelectAmenity: (amenity: Amenity) => void;
  onSelectRouteNode?: (nodeIndex: number) => void;
  onMoveStop?: (stopId: string, coords: [number, number]) => void;
  onSelectIconStamp?: (stamp: MapIconStamp) => void;
  onMoveIconStamp?: (iconId: string, coords: [number, number]) => void;
  onActivateRadial?: (target: RadialTarget | null) => void;
}

export function MapPinsLayer({
  config,
  stops,
  activeRoute,
  visibleAmenities,
  mapIconsProjected,
  resolvedRouteNodes,
  selectedStopId,
  selectedAmenityId,
  selectedIconId,
  playingStopId,
  isUnlocked,
  editorMode,
  editorTool,
  labelAttenuation,
  nodeDragRef,
  clientToGeoCoords,
  startLongPress,
  clearLongPress,
  cancelNodeDrag,
  onSelectStop,
  onSelectAmenity,
  onSelectRouteNode,
  onMoveStop,
  onSelectIconStamp,
  onMoveIconStamp,
  onActivateRadial
}: MapPinsLayerProps) {
  return (
    <>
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
            {isPartner &&
            (isSelected || labelAttenuation.partnerBadgeOpacity > 0.02) ? (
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
                  whiteSpace: "nowrap",
                  opacity: isSelected
                    ? 1
                    : labelAttenuation.partnerBadgeOpacity,
                  transition: "opacity 160ms ease"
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
        const pinBg =
          isSelected || isPlaying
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
                    if (
                      nd?.kind !== "stop" ||
                      nd.stopId !== stop.id ||
                      nd.pointerId !== e.pointerId
                    ) {
                      return;
                    }
                    if (
                      Math.hypot(e.clientX - nd.startX, e.clientY - nd.startY) >
                      4
                    ) {
                      nd.moved = true;
                      clearLongPress();
                    }
                    if (nd.moved) {
                      const nextCoords = clientToGeoCoords(
                        e.clientX,
                        e.clientY
                      );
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
                    if (
                      nd?.kind !== "stop" ||
                      nd.stopId !== stop.id ||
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
            {isSelected || labelAttenuation.detailLabelOpacity > 0.02 ? (
              <span
                data-testid={`stop-pin-label-${stop.id}`}
                style={{
                  marginTop: "3px",
                  padding: "2px 6px",
                  borderRadius: "9999px",
                  backgroundColor: "rgba(255, 253, 249, 0.92)",
                  color: "#2b211a",
                  border: "1px solid rgba(92, 64, 51, 0.28)",
                  fontSize: "0.64rem",
                  fontWeight: 700,
                  lineHeight: 1.15,
                  whiteSpace: "nowrap",
                  maxWidth: "150px",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  boxShadow: "0 1px 4px rgba(30,27,24,0.2)",
                  opacity: isSelected
                    ? 1
                    : labelAttenuation.detailLabelOpacity,
                  transition: "opacity 160ms ease",
                  pointerEvents: "none"
                }}
              >
                {stop.title}
              </span>
            ) : null}
          </button>
        );
      })}

      {/* Placed Map Icon Stamps */}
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
                      nd?.kind !== "icon_stamp" ||
                      nd.iconId !== stamp.id ||
                      nd.pointerId !== e.pointerId
                    ) {
                      return;
                    }
                    if (
                      Math.hypot(e.clientX - nd.startX, e.clientY - nd.startY) >
                      4
                    ) {
                      nd.moved = true;
                      clearLongPress();
                    }
                    if (nd.moved) {
                      const nextCoords = clientToGeoCoords(
                        e.clientX,
                        e.clientY
                      );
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
                      nd?.kind !== "icon_stamp" ||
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
            {stamp.label &&
            (isSelected || labelAttenuation.detailLabelOpacity > 0.02) ? (
              <span
                data-testid={`map-icon-label-${stamp.id}`}
                style={{
                  position: "absolute",
                  top: "100%",
                  left: "50%",
                  transform: `translate(-50%, 3px) rotate(${-stamp.rotationDeg}deg)`,
                  padding: "1px 5px",
                  borderRadius: "9999px",
                  backgroundColor: "rgba(255, 253, 249, 0.92)",
                  color: "#2b211a",
                  border: "1px solid rgba(92, 64, 51, 0.25)",
                  fontSize: "0.62rem",
                  fontWeight: 700,
                  lineHeight: 1.15,
                  whiteSpace: "nowrap",
                  boxShadow: "0 1px 3px rgba(30,27,24,0.2)",
                  opacity: isSelected
                    ? 1
                    : labelAttenuation.detailLabelOpacity,
                  transition: "opacity 160ms ease",
                  pointerEvents: "none"
                }}
              >
                {stamp.label}
              </span>
            ) : null}
          </button>
        );
      })}
    </>
  );
}
