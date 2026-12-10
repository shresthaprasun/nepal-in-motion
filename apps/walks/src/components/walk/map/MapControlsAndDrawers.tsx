import {
  AMENITY_CATEGORIES,
  type Amenity,
  type AmenityCategory,
  type MapIconStamp,
  type MapShape,
  type RouteDefinition,
  type RouteNode,
  type SiteConfig,
  type Stop,
  type WalkMode
} from "@nepal-in-motion/shared";
import {
  CoffeeIcon,
  CompassIcon,
  FlameIcon,
  LayersIcon,
  ListIcon,
  LocateIcon,
  MapPinIcon,
  MinusIcon,
  PlusIcon,
  ResetViewIcon,
  RestroomIcon,
  RouteIcon,
  ShoeStandIcon,
  TempleIcon,
  WaterIcon
} from "../../icons";
import { MapFloatingDrawer } from "./MapFloatingDrawer";
import { MapItemsDirectoryDrawer } from "./MapItemsDirectoryDrawer";
import { getEffectiveMaxZoom } from "./mapMath";
import type { RadialTarget } from "./mapTypes";

export function renderAmenityCategoryIcon(category: AmenityCategory) {
  switch (category) {
    case "restroom":
      return <RestroomIcon size={15} />;
    case "shoe_stand":
      return <ShoeStandIcon size={15} />;
    case "water":
      return <WaterIcon size={15} />;
    case "aarati_viewpoint":
      return <FlameIcon size={15} />;
    case "partner_spot":
      return <CoffeeIcon size={15} />;
  }
}

export type ActiveMapDrawer =
  | "none"
  | "routes"
  | "quickfind"
  | "layers"
  | "items";

export interface MapControlsAndDrawersProps {
  config: SiteConfig;
  stops: Stop[];
  activeRoute: RouteDefinition;
  allRoutes?: Record<WalkMode, RouteDefinition>;
  activeMode?: WalkMode;
  amenities: Amenity[];
  activeAmenityCategories: Set<AmenityCategory>;
  resolvedRouteNodes: RouteNode[];
  editorMode: boolean;
  zoom: number;
  overlayVisible: boolean;
  overlayOpacity: number;
  activeDrawer: ActiveMapDrawer;
  itemsListOpen?: boolean;
  onCloseItemsList?: () => void;
  onSetActiveDrawer: (drawer: ActiveMapDrawer) => void;
  onZoomBy: (delta: number) => void;
  onResetView: () => void;
  onLocateClick: () => void;
  onSetOverlayVisible: (visible: boolean) => void;
  onSetOverlayOpacity: (opacity: number) => void;
  onChangeMode?: (mode: WalkMode) => void;
  onToggleAmenityCategory?: (category: AmenityCategory) => void;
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

const QUICK_FIND_CATEGORIES = AMENITY_CATEGORIES.map((c) => ({
  id: c.id,
  label: c.shortLabel
}));

export function MapControlsAndDrawers({
  config,
  stops,
  activeRoute,
  allRoutes,
  activeMode,
  amenities,
  activeAmenityCategories,
  resolvedRouteNodes,
  editorMode,
  zoom,
  overlayVisible,
  overlayOpacity,
  activeDrawer,
  itemsListOpen = false,
  onCloseItemsList,
  onSetActiveDrawer,
  onZoomBy,
  onResetView,
  onLocateClick,
  onSetOverlayVisible,
  onSetOverlayOpacity,
  onChangeMode,
  onToggleAmenityCategory,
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
}: MapControlsAndDrawersProps) {
  const toggleDrawer = (target: ActiveMapDrawer) => {
    onSetActiveDrawer(activeDrawer === target ? "none" : target);
  };

  return (
    <>
      {/* North Direction Compass Badge (when custom bearing is configured) */}
      {typeof config.northBearingDeg === "number" &&
      config.northBearingDeg !== 0 ? (
        <div
          data-testid="map-north-compass"
          aria-label={`North bearing ${config.northBearingDeg} degrees`}
          style={{
            position: "absolute",
            top: "12px",
            left: "12px",
            zIndex: 24,
            width: "44px",
            height: "44px",
            borderRadius: "9999px",
            backgroundColor: "rgba(255, 253, 249, 0.94)",
            border: "1.5px solid var(--color-border-strong)",
            boxShadow: "var(--shadow-sm)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            pointerEvents: "none",
            transform: `rotate(${config.northBearingDeg}deg)`
          }}
        >
          <span
            style={{
              fontSize: "0.7rem",
              fontWeight: 800,
              color: "var(--color-crimson)",
              lineHeight: 1
            }}
          >
            ▲
          </span>
          <span
            style={{
              fontSize: "0.62rem",
              fontWeight: 800,
              color: "var(--color-ink)",
              lineHeight: 1
            }}
          >
            N
          </span>
        </div>
      ) : null}

      {/* Floating Right-Hand Map Controls */}
      <div
        style={{
          position: "absolute",
          top: "50%",
          right: "10px",
          transform: "translateY(-50%)",
          zIndex: 25,
          display: "flex",
          flexDirection: "column",
          gap: "8px"
        }}
      >
        <button
          type="button"
          className="icon-btn"
          data-testid="map-zoom-in"
          onClick={() => onZoomBy(1)}
          disabled={zoom >= getEffectiveMaxZoom(config)}
          aria-label="Zoom in"
          title="Zoom in"
        >
          <PlusIcon size={20} />
        </button>
        <button
          type="button"
          className="icon-btn"
          data-testid="map-zoom-out"
          onClick={() => onZoomBy(-1)}
          disabled={zoom <= config.minZoom}
          aria-label="Zoom out"
          title="Zoom out"
        >
          <MinusIcon size={20} />
        </button>
        <button
          type="button"
          className="icon-btn"
          data-testid="map-reset-view"
          onClick={onResetView}
          aria-label="Reset View"
          title="Reset View"
        >
          <ResetViewIcon size={20} />
        </button>
        <button
          type="button"
          className="icon-btn"
          data-testid="map-locate-me"
          onClick={onLocateClick}
          aria-label="Locate Me"
          title="Locate Me"
        >
          <LocateIcon size={20} />
        </button>

        {allRoutes && onChangeMode ? (
          <button
            type="button"
            className="icon-btn"
            data-testid="map-routes-drawer-toggle"
            aria-pressed={activeDrawer === "routes"}
            aria-expanded={activeDrawer === "routes"}
            aria-label="Walking routes"
            title="Walking routes"
            onClick={() => toggleDrawer("routes")}
            style={
              activeDrawer === "routes"
                ? {
                    backgroundColor: "var(--color-teal)",
                    color: "#ffffff",
                    borderColor: "var(--color-teal-dark)"
                  }
                : undefined
            }
          >
            <RouteIcon size={20} />
          </button>
        ) : null}

        {onToggleAmenityCategory ? (
          <button
            type="button"
            className="icon-btn"
            data-testid="map-quickfind-drawer-toggle"
            aria-pressed={
              activeDrawer === "quickfind" || activeAmenityCategories.size > 0
            }
            aria-expanded={activeDrawer === "quickfind"}
            aria-label="Quick-find spots"
            title="Quick-find spots"
            onClick={() => toggleDrawer("quickfind")}
            style={{
              position: "relative",
              ...(activeDrawer === "quickfind" ||
              activeAmenityCategories.size > 0
                ? {
                    backgroundColor: "var(--color-gold)",
                    color: "#ffffff",
                    borderColor: "var(--color-gold)"
                  }
                : {})
            }}
          >
            <MapPinIcon size={20} />
            {activeAmenityCategories.size > 0 ? (
              <span
                aria-hidden="true"
                style={{
                  position: "absolute",
                  top: "-4px",
                  right: "-4px",
                  minWidth: "16px",
                  height: "16px",
                  borderRadius: "9999px",
                  backgroundColor: "var(--color-crimson)",
                  color: "#ffffff",
                  fontSize: "0.62rem",
                  fontWeight: 800,
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: "0 4px",
                  border: "1.5px solid #ffffff"
                }}
              >
                {activeAmenityCategories.size}
              </span>
            ) : null}
          </button>
        ) : null}

        {config.officialMapOverlay ? (
          <button
            type="button"
            className="icon-btn"
            data-testid="map-2d-layer-toggle"
            aria-pressed={overlayVisible && overlayOpacity > 0}
            aria-expanded={activeDrawer === "layers"}
            aria-label={config.officialMapOverlay.label ?? "Official 2D Map Layer"}
            title={config.officialMapOverlay.label ?? "Official 2D Map Layer"}
            onClick={() => toggleDrawer("layers")}
            style={
              overlayVisible && overlayOpacity > 0
                ? {
                    backgroundColor: "var(--color-crimson)",
                    color: "#ffffff",
                    borderColor: "var(--color-crimson)"
                  }
                : undefined
            }
          >
            <LayersIcon size={20} />
          </button>
        ) : null}

        {editorMode ? (
          <button
            type="button"
            className="icon-btn"
            data-testid="map-items-list-toggle"
            aria-pressed={activeDrawer === "items"}
            aria-expanded={activeDrawer === "items"}
            aria-label="List all map items"
            title="List all map items"
            onClick={() => toggleDrawer("items")}
            style={
              activeDrawer === "items"
                ? {
                    backgroundColor: "var(--color-gold)",
                    color: "#ffffff",
                    borderColor: "var(--color-gold)"
                  }
                : undefined
            }
          >
            <ListIcon size={20} />
          </button>
        ) : null}
      </div>

      {/* Walking Routes Drawer */}
      {activeDrawer === "routes" && allRoutes && onChangeMode ? (
        <MapFloatingDrawer
          testId="map-routes-drawer"
          ariaLabel="Walking routes"
          title="Walking Routes"
          closeAriaLabel="Close walking routes panel"
          onClose={() => onSetActiveDrawer("none")}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            {(["sightseeing", "worship"] as const).map((m) => {
              const r = allRoutes[m];
              if (!r) return null;
              const isActive = activeMode === m;
              return (
                <button
                  key={m}
                  type="button"
                  data-mode={m}
                  data-testid={`mode-btn-${m}`}
                  aria-pressed={isActive}
                  onClick={() => onChangeMode(m)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "8px",
                    padding: "9px 10px",
                    borderRadius: "var(--radius-sm)",
                    border: isActive
                      ? `2px solid ${m === "worship" ? "var(--color-crimson)" : "var(--color-teal)"}`
                      : "1px solid var(--color-border-strong)",
                    backgroundColor: isActive
                      ? m === "worship"
                        ? "var(--color-crimson-soft)"
                        : "var(--color-teal-soft)"
                      : "var(--color-bg-card)",
                    color: "var(--color-ink)",
                    textAlign: "left"
                  }}
                >
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "7px",
                      fontWeight: 700,
                      fontSize: "0.82rem"
                    }}
                  >
                    {m === "worship" ? (
                      <TempleIcon
                        size={15}
                        style={{ color: "var(--color-crimson)" }}
                      />
                    ) : (
                      <CompassIcon
                        size={15}
                        style={{ color: "var(--color-teal-dark)" }}
                      />
                    )}
                    <span>{r.label}</span>
                  </span>
                  <span
                    style={{
                      fontSize: "0.72rem",
                      color: "var(--color-ink-muted)",
                      fontWeight: 600
                    }}
                  >
                    {r.stopIds.length} stops · {r.estimatedMinutes}m
                  </span>
                </button>
              );
            })}
          </div>
        </MapFloatingDrawer>
      ) : null}

      {/* Quick-Find Spots Drawer */}
      {activeDrawer === "quickfind" && onToggleAmenityCategory ? (
        <MapFloatingDrawer
          testId="map-quickfind-drawer"
          ariaLabel="Quick-find spots"
          title="Quick-Find Spots"
          closeAriaLabel="Close quick-find spots panel"
          onClose={() => onSetActiveDrawer("none")}
        >
          <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
            {QUICK_FIND_CATEGORIES.map((cat) => {
              const active = activeAmenityCategories.has(cat.id);
              const count = amenities.filter((a) => a.category === cat.id).length;
              return (
                <button
                  key={cat.id}
                  type="button"
                  data-testid={`amenity-toggle-${cat.id}`}
                  aria-pressed={active}
                  onClick={() => onToggleAmenityCategory(cat.id)}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "5px",
                    padding: "7px 11px",
                    borderRadius: "9999px",
                    border: active
                      ? "1.5px solid var(--color-teal-dark)"
                      : "1px solid var(--color-border-strong)",
                    backgroundColor: active
                      ? "var(--color-teal)"
                      : "var(--color-bg-card)",
                    color: active ? "#ffffff" : "var(--color-ink)",
                    fontSize: "0.76rem",
                    fontWeight: 700
                  }}
                >
                  {renderAmenityCategoryIcon(cat.id)}
                  <span>
                    {cat.label}
                    {count > 0 ? ` (${count})` : ""}
                  </span>
                </button>
              );
            })}
          </div>
        </MapFloatingDrawer>
      ) : null}

      {/* Editor Map Items Directory Drawer (toggled from left toolbar List button or right controls) */}
      {itemsListOpen || (editorMode && activeDrawer === "items") ? (
        <MapItemsDirectoryDrawer
          config={config}
          stops={stops}
          activeRoute={activeRoute}
          resolvedRouteNodes={resolvedRouteNodes}
          onClose={() => {
            onSetActiveDrawer("none");
            onCloseItemsList?.();
          }}
          onCenterOnCoords={onCenterOnCoords}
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
      ) : null}

      {/* Floating 2D / 2.5D Layer Blend Panel */}
      {config.officialMapOverlay && activeDrawer === "layers" ? (
        <MapFloatingDrawer
          testId="map-2d-layer-panel"
          ariaLabel="Map layer controls"
          title={`${config.officialMapOverlay.label ?? "Official 2D Map"} · ${overlayVisible ? `${Math.round(overlayOpacity * 100)}%` : "Off"}`}
          closeAriaLabel="Close map layer controls"
          maxWidthPx={260}
          onClose={() => onSetActiveDrawer("none")}
        >
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: "6px"
            }}
          >
            {(
              [
                { id: "25d", label: "2.5D", visible: false, opacity: 0 },
                { id: "blend", label: "10%", visible: true, opacity: 0.1 },
                { id: "2d", label: "2D Map", visible: true, opacity: 1 }
              ] as const
            ).map((preset) => {
              const isActive =
                (!overlayVisible && !preset.visible) ||
                (overlayVisible &&
                  preset.visible &&
                  Math.abs(overlayOpacity - preset.opacity) < 0.04);
              return (
                <button
                  key={preset.id}
                  type="button"
                  data-testid={`map-layer-preset-${preset.id}`}
                  aria-pressed={isActive}
                  onClick={() => {
                    onSetOverlayVisible(preset.visible);
                    if (preset.visible) onSetOverlayOpacity(preset.opacity);
                  }}
                  style={{
                    minHeight: "34px",
                    padding: "4px 6px",
                    borderRadius: "var(--radius-sm)",
                    border: isActive
                      ? "1.5px solid var(--color-crimson)"
                      : "1px solid var(--color-border-strong)",
                    backgroundColor: isActive
                      ? "var(--color-crimson-soft)"
                      : "var(--color-bg-card)",
                    color: isActive ? "var(--color-crimson)" : "var(--color-ink)",
                    fontSize: "0.75rem",
                    fontWeight: 700
                  }}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          <label
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              fontSize: "0.7rem",
              color: "var(--color-ink-muted)"
            }}
          >
            <span>Opacity</span>
            <input
              type="range"
              data-testid="map-2d-opacity-slider"
              aria-label="Official 2D map opacity"
              min={0}
              max={100}
              step={5}
              value={overlayVisible ? Math.round(overlayOpacity * 100) : 0}
              onChange={(e) => {
                const pct = Number(e.target.value);
                onSetOverlayVisible(pct > 0);
                onSetOverlayOpacity(pct / 100);
              }}
              style={{ flex: 1, accentColor: "var(--color-crimson)" }}
            />
          </label>
        </MapFloatingDrawer>
      ) : null}
    </>
  );
}
