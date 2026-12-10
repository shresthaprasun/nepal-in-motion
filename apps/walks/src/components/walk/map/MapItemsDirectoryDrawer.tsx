import type { CSSProperties } from "react";
import type {
  MapIconStamp,
  MapShape,
  RouteDefinition,
  RouteNode,
  SiteConfig,
  Stop
} from "@nepal-in-motion/shared";
import { TrashIcon } from "../../icons";
import { renderHeritageIcon } from "../mapIconRegistry";
import { MapFloatingDrawer } from "./MapFloatingDrawer";
import { computeCoordsCentroid } from "./mapMath";
import type { RadialTarget } from "./mapTypes";

export interface MapItemsDirectoryDrawerProps {
  config: SiteConfig;
  stops: Stop[];
  activeRoute: RouteDefinition;
  resolvedRouteNodes: RouteNode[];
  onClose: () => void;
  onCenterOnCoords: (coords: [number, number]) => void;
  onRouteClick?: () => void;
  onDeleteRouteNode?: (index: number) => void;
  onSelectShape?: (shape: MapShape) => void;
  onDeleteShape?: (shapeId: string) => void;
  onSelectIconStamp?: (icon: MapIconStamp) => void;
  onDeleteIconStamp?: (iconId: string) => void;
  onDeleteRestrictedZone?: (zoneId: string) => void;
  onDeleteElevationPoint?: (elevId: string) => void;
  onActivateRadial?: (target: RadialTarget | null) => void;
  onOpenDetailsForm?: (target: RadialTarget) => void;
}

const sectionHeadingStyle: CSSProperties = {
  fontSize: "0.68rem",
  fontWeight: 800,
  textTransform: "uppercase",
  color: "var(--color-ink-muted)"
};

const rowCardStyle: CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: "6px",
  padding: "5px 7px",
  borderRadius: "var(--radius-sm)",
  border: "1px solid var(--color-border)",
  backgroundColor: "var(--color-bg-card)",
  fontSize: "0.76rem"
};

const rowLabelBtnStyle: CSSProperties = {
  flex: 1,
  minWidth: 0,
  border: "none",
  background: "transparent",
  textAlign: "left",
  padding: 0,
  fontWeight: 600,
  color: "var(--color-ink)",
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap"
};

const deleteIconBtnStyle: CSSProperties = {
  border: "none",
  background: "transparent",
  padding: "2px",
  color: "var(--color-crimson)",
  display: "inline-flex"
};

export function MapItemsDirectoryDrawer({
  config,
  stops,
  activeRoute,
  resolvedRouteNodes,
  onClose,
  onCenterOnCoords,
  onRouteClick,
  onDeleteRouteNode,
  onSelectShape,
  onDeleteShape,
  onSelectIconStamp,
  onDeleteIconStamp,
  onDeleteRestrictedZone,
  onDeleteElevationPoint,
  onActivateRadial,
  onOpenDetailsForm
}: MapItemsDirectoryDrawerProps) {
  const anchorNodes = resolvedRouteNodes
    .map((node, index) => ({ node, index }))
    .filter((entry) => entry.node.type === "waypoint");

  const totalItemsCount =
    1 + // 2D base map image
    stops.length +
    anchorNodes.length +
    (config.shapes?.length ?? 0) +
    (config.mapIcons?.length ?? 0) +
    config.restrictedZones.length +
    (config.elevationPoints?.length ?? 0);

  return (
    <MapFloatingDrawer
      testId="map-items-list-panel"
      ariaLabel="All map items"
      title={`Map Items (${totalItemsCount})`}
      closeAriaLabel="Close map items list"
      maxWidthPx={290}
      maxHeightPx={460}
      onClose={onClose}
    >
      {/* 1. Base 2D Image Layer */}
      <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
        <span style={sectionHeadingStyle}>Base Layer (2D Image)</span>
        <button
          type="button"
          data-testid="map-list-base-image"
          onClick={() => onCenterOnCoords(config.defaultCenter)}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "6px 8px",
            borderRadius: "var(--radius-sm)",
            border: "1px solid var(--color-border-strong)",
            backgroundColor: "var(--color-bg-cream)",
            fontSize: "0.78rem",
            fontWeight: 700,
            color: "var(--color-ink)",
            textAlign: "left"
          }}
        >
          <span
            style={{
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap"
            }}
          >
            {config.officialMapOverlay?.label ?? `${config.shortName} 2D Base Map`}
          </span>
          <span
            style={{
              fontSize: "0.68rem",
              fontWeight: 700,
              color: "var(--color-ink-muted)",
              flexShrink: 0,
              marginLeft: "6px"
            }}
          >
            Base
          </span>
        </button>
      </div>

      {/* 2. Route & Anchors */}
      <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
        <span style={sectionHeadingStyle}>
          Route &amp; Anchors ({anchorNodes.length} anchors · {resolvedRouteNodes.length} nodes)
        </span>
        <button
          type="button"
          data-testid="map-list-route-item"
          onClick={() => {
            onRouteClick?.();
            onClose();
          }}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "6px 8px",
            borderRadius: "var(--radius-sm)",
            border: "1px solid var(--color-border)",
            backgroundColor: "var(--color-bg-card)",
            fontSize: "0.78rem",
            fontWeight: 600,
            textAlign: "left"
          }}
        >
          <span>
            {activeRoute.label} (
            {activeRoute.directed ? "Directed" : "Undirected"})
          </span>
          <span style={{ fontSize: "0.7rem", color: "var(--color-teal-dark)" }}>
            Route
          </span>
        </button>
        {anchorNodes.map(({ node, index }, anchorIdx) => (
          <div
            key={node.id}
            data-testid={`map-list-anchor-${node.id}`}
            style={rowCardStyle}
          >
            <button
              type="button"
              onClick={() => {
                onCenterOnCoords(node.coords);
                onActivateRadial?.({
                  kind: "route_node",
                  index,
                  coords: node.coords
                });
              }}
              style={rowLabelBtnStyle}
            >
              Anchor #{anchorIdx + 1} (node {index + 1})
            </button>
            <button
              type="button"
              aria-label={`Delete Anchor #${anchorIdx + 1}`}
              onClick={() => onDeleteRouteNode?.(index)}
              style={deleteIconBtnStyle}
            >
              <TrashIcon size={13} />
            </button>
          </div>
        ))}
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
        <span style={sectionHeadingStyle}>Spots / Stops ({stops.length})</span>
        {stops.map((stop) => (
          <div
            key={stop.id}
            data-testid={`map-list-stop-${stop.id}`}
            style={rowCardStyle}
          >
            <button
              type="button"
              onClick={() => {
                onCenterOnCoords(stop.coords);
                onActivateRadial?.({
                  kind: "stop",
                  id: stop.id,
                  coords: stop.coords
                });
              }}
              style={{
                ...rowLabelBtnStyle,
                display: "flex",
                alignItems: "center",
                gap: "6px"
              }}
            >
              <span
                style={{
                  flexShrink: 0,
                  fontWeight: 800,
                  color: "var(--color-crimson)"
                }}
              >
                #{stop.order}
              </span>
              <span
                style={{
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap"
                }}
              >
                {stop.title}
              </span>
            </button>
            <button
              type="button"
              aria-label={`Edit ${stop.title}`}
              onClick={() => {
                onOpenDetailsForm?.({
                  kind: "stop",
                  id: stop.id,
                  coords: stop.coords
                });
                onClose();
              }}
              style={{
                border: "none",
                background: "transparent",
                padding: "2px 4px",
                color: "var(--color-teal-dark)",
                fontSize: "0.7rem",
                fontWeight: 700
              }}
            >
              Form
            </button>
          </div>
        ))}
      </div>

      {(config.shapes?.length ?? 0) > 0 ? (
        <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
          <span style={sectionHeadingStyle}>
            Polygons &amp; Line Strips ({config.shapes?.length ?? 0})
          </span>
          {(config.shapes ?? []).map((sh) => {
            const center = computeCoordsCentroid(
              sh.points,
              config.defaultCenter
            );
            return (
              <div
                key={sh.id}
                data-testid={`map-list-shape-${sh.id}`}
                style={rowCardStyle}
              >
                <span
                  style={{
                    width: "10px",
                    height: "10px",
                    borderRadius: "9999px",
                    backgroundColor: sh.color,
                    flexShrink: 0
                  }}
                />
                <button
                  type="button"
                  onClick={() => {
                    onCenterOnCoords(center);
                    onSelectShape?.(sh);
                    onActivateRadial?.({
                      kind: "shape",
                      id: sh.id,
                      coords: center
                    });
                  }}
                  style={rowLabelBtnStyle}
                >
                  {sh.label} (
                  {sh.geometry === "polygon"
                    ? sh.polygonKind === "border"
                      ? "Border"
                      : "Zone"
                    : "Line"}
                  )
                </button>
                <button
                  type="button"
                  aria-label={`Delete ${sh.label}`}
                  onClick={() => onDeleteShape?.(sh.id)}
                  style={deleteIconBtnStyle}
                >
                  <TrashIcon size={13} />
                </button>
              </div>
            );
          })}
        </div>
      ) : null}

      {(config.mapIcons?.length ?? 0) > 0 ? (
        <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
          <span style={sectionHeadingStyle}>
            Icons ({config.mapIcons?.length ?? 0})
          </span>
          {(config.mapIcons ?? []).map((ic) => (
            <div
              key={ic.id}
              data-testid={`map-list-icon-${ic.id}`}
              style={rowCardStyle}
            >
              <button
                type="button"
                onClick={() => {
                  onCenterOnCoords(ic.coords);
                  onSelectIconStamp?.(ic);
                  onActivateRadial?.({
                    kind: "icon",
                    id: ic.id,
                    coords: ic.coords
                  });
                }}
                style={{
                  ...rowLabelBtnStyle,
                  display: "flex",
                  alignItems: "center",
                  gap: "6px"
                }}
              >
                {renderHeritageIcon(ic.icon, 14)}
                <span
                  style={{
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap"
                  }}
                >
                  {ic.label} ({ic.rotationDeg}°)
                </span>
              </button>
              <button
                type="button"
                aria-label={`Delete ${ic.label}`}
                onClick={() => onDeleteIconStamp?.(ic.id)}
                style={deleteIconBtnStyle}
              >
                <TrashIcon size={13} />
              </button>
            </div>
          ))}
        </div>
      ) : null}

      {config.restrictedZones.length > 0 ? (
        <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
          <span style={sectionHeadingStyle}>
            Restricted Zones ({config.restrictedZones.length})
          </span>
          {config.restrictedZones.map((zone) => {
            const center = computeCoordsCentroid(
              zone.polygon,
              config.defaultCenter
            );
            return (
              <div
                key={zone.id}
                data-testid={`map-list-zone-${zone.id}`}
                style={rowCardStyle}
              >
                <button
                  type="button"
                  onClick={() => {
                    onCenterOnCoords(center);
                    onActivateRadial?.({
                      kind: "restricted_zone",
                      id: zone.id,
                      coords: center
                    });
                  }}
                  style={rowLabelBtnStyle}
                >
                  {zone.badgeText}
                </button>
                <button
                  type="button"
                  aria-label={`Delete ${zone.badgeText}`}
                  onClick={() => onDeleteRestrictedZone?.(zone.id)}
                  style={deleteIconBtnStyle}
                >
                  <TrashIcon size={13} />
                </button>
              </div>
            );
          })}
        </div>
      ) : null}

      {(config.elevationPoints?.length ?? 0) > 0 ? (
        <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
          <span style={sectionHeadingStyle}>
            2.5D Elevation ({config.elevationPoints?.length ?? 0})
          </span>
          {(config.elevationPoints ?? []).map((ep) => (
            <div
              key={ep.id}
              data-testid={`map-list-elev-${ep.id}`}
              style={rowCardStyle}
            >
              <button
                type="button"
                onClick={() => onCenterOnCoords(ep.coords)}
                style={rowLabelBtnStyle}
              >
                {ep.label ?? `${Math.round(ep.elevationMeters)}m Peak`}
              </button>
              <button
                type="button"
                aria-label="Delete elevation point"
                onClick={() => onDeleteElevationPoint?.(ep.id)}
                style={deleteIconBtnStyle}
              >
                <TrashIcon size={13} />
              </button>
            </div>
          ))}
        </div>
      ) : null}
    </MapFloatingDrawer>
  );
}
