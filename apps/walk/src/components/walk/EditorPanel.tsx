import type {
  MapIconStamp,
  MapShape,
  RestrictedZone,
  RouteDefinition,
  RouteNode,
  Stop,
  StopIconType,
  WalkMode
} from "@nepal-invites/shared";
import { CloseIcon } from "../icons";
import { renderHeritageIcon } from "./mapIconRegistry";
import {
  EditorToolbar,
  type EditorToolbarProps
} from "./editor/EditorToolbar";
import { IconStampForm } from "./editor/IconStampForm";
import { RestrictedZoneForm } from "./editor/RestrictedZoneForm";
import { RouteForm } from "./editor/RouteForm";
import { ShapeForm } from "./editor/ShapeForm";
import { StopForm } from "./editor/StopForm";
import type { EditorTool } from "./editor/styles";

export { EditorToolbar };
export type { EditorTool, EditorToolbarProps };

export function renderStopIconPreview(icon: StopIconType, order?: number) {
  return renderHeritageIcon(icon, 15, order);
}

export interface EditorPanelProps {
  tool: EditorTool;
  selectedStop: Stop | null;
  selectedZone: RestrictedZone | null;
  selectedShape: MapShape | null;
  selectedIcon: MapIconStamp | null;
  formMode: "stop" | "route" | "shape" | "icon" | "restricted_zone";
  allStops: Stop[];
  activeRoute: RouteDefinition;
  routeNodes: RouteNode[];
  selectedRouteNodeIndex: number | null;
  restrictedZones: RestrictedZone[];
  shapes: MapShape[];
  draftShapePoints: [number, number][];
  draftZonePoints: [number, number][];
  relocatingStopId: string | null;
  onUpdateStop: (stopId: string, patch: Partial<Stop>) => void;
  onDeleteStop: (stopId: string) => void;
  onToggleRelocateStop: (stopId: string) => void;
  onToggleStopMode: (stopId: string, targetMode: WalkMode) => void;
  onUpdateRoute: (patch: Partial<RouteDefinition>) => void;
  onSelectRouteNode: (index: number | null) => void;
  onUpdateRouteNode: (index: number, patch: Partial<RouteNode>) => void;
  onMoveRouteNodeOrder: (index: number, direction: -1 | 1) => void;
  onDeleteRouteNode: (index: number) => void;
  onUndoRoutePoint: () => void;
  onReverseRoute: () => void;
  onSyncRouteFromStops: () => void;
  onClearRoute: () => void;
  onUndoZonePoint: () => void;
  onQuickBoxZone: () => void;
  onFinishZone: () => void;
  onClearZoneDraft: () => void;
  onSelectZone: (zone: RestrictedZone | null) => void;
  onUpdateZone: (zoneId: string, patch: Partial<RestrictedZone>) => void;
  onDeleteZone: (zoneId: string) => void;
  onUndoShapePoint: () => void;
  onClearShapeDraft: () => void;
  onFinishLineStrip: () => void;
  onCloseShapeAsPolygon: () => void;
  onSelectShape: (shape: MapShape | null) => void;
  onUpdateShape: (shapeId: string, patch: Partial<MapShape>) => void;
  onDeleteShape: (shapeId: string) => void;
  onUpdateIconStamp: (iconId: string, patch: Partial<MapIconStamp>) => void;
  onDeleteIconStamp: (iconId: string) => void;
  onSaveAndClose: () => void;
  onClosePanel: () => void;
}

export function EditorPanel(props: EditorPanelProps) {
  const {
    tool,
    selectedStop,
    selectedZone,
    selectedShape,
    selectedIcon,
    formMode,
    activeRoute,
    onSaveAndClose,
    onClosePanel
  } = props;

  const showRouteEditor = formMode === "route";
  const showShapeEditor = formMode === "shape" && Boolean(selectedShape);
  const showIconEditor = formMode === "icon" && Boolean(selectedIcon);
  const showRestrictedEditor = formMode === "restricted_zone";
  const showStopEditor = formMode === "stop" && Boolean(selectedStop);

  if (
    !showRouteEditor &&
    !showShapeEditor &&
    !showIconEditor &&
    !showRestrictedEditor &&
    !showStopEditor
  ) {
    return null;
  }

  const heading = showRouteEditor
    ? `Edit ${activeRoute.label} Route`
    : showIconEditor
      ? `Edit Icon: ${selectedIcon?.label ?? ""}`
      : showShapeEditor
        ? `Edit ${selectedShape?.geometry === "polygon" ? (selectedShape.polygonKind === "border" ? "Border" : "Zone") : "Line Strip"}`
        : showRestrictedEditor
          ? selectedZone
            ? "Edit Restricted Spot"
            : "Restrictive Spots & Zones"
          : `Edit Stop #${selectedStop?.order ?? ""}`;

  return (
    <aside
      className="stop-inspector"
      data-testid="editor-panel"
      aria-label="Map Editor Panel"
      style={{
        maxHeight: "48dvh",
        bottom: 0,
        borderTop: "2px solid var(--color-gold)"
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "10px",
          marginBottom: "12px"
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <span className="badge badge-gold">Editor Mode</span>
          <h2 style={{ fontSize: "1rem", margin: 0 }}>{heading}</h2>
        </div>

        <button
          type="button"
          className="icon-btn"
          data-testid="close-editor-panel"
          onClick={onClosePanel}
          aria-label="Close editor panel"
        >
          <CloseIcon size={18} />
        </button>
      </div>

      {showStopEditor && selectedStop ? (
        <StopForm
          stop={selectedStop}
          relocatingStopId={props.relocatingStopId}
          onUpdateStop={props.onUpdateStop}
          onDeleteStop={props.onDeleteStop}
          onToggleRelocateStop={props.onToggleRelocateStop}
          onToggleStopMode={props.onToggleStopMode}
        />
      ) : null}

      {showRouteEditor ? (
        <RouteForm
          activeRoute={props.activeRoute}
          allStops={props.allStops}
          routeNodes={props.routeNodes}
          selectedRouteNodeIndex={props.selectedRouteNodeIndex}
          onUpdateRoute={props.onUpdateRoute}
          onSelectRouteNode={props.onSelectRouteNode}
          onUpdateRouteNode={props.onUpdateRouteNode}
          onMoveRouteNodeOrder={props.onMoveRouteNodeOrder}
          onDeleteRouteNode={props.onDeleteRouteNode}
          onUndoRoutePoint={props.onUndoRoutePoint}
          onReverseRoute={props.onReverseRoute}
          onSyncRouteFromStops={props.onSyncRouteFromStops}
          onClearRoute={props.onClearRoute}
        />
      ) : null}

      {showShapeEditor && selectedShape ? (
        <ShapeForm
          tool={tool}
          shape={selectedShape}
          draftShapePoints={props.draftShapePoints}
          onUndoShapePoint={props.onUndoShapePoint}
          onClearShapeDraft={props.onClearShapeDraft}
          onFinishLineStrip={props.onFinishLineStrip}
          onCloseShapeAsPolygon={props.onCloseShapeAsPolygon}
          onUpdateShape={props.onUpdateShape}
          onDeleteShape={props.onDeleteShape}
        />
      ) : null}

      {showRestrictedEditor ? (
        <RestrictedZoneForm
          tool={tool}
          selectedZone={props.selectedZone}
          restrictedZones={props.restrictedZones}
          draftZonePoints={props.draftZonePoints}
          onUndoZonePoint={props.onUndoZonePoint}
          onQuickBoxZone={props.onQuickBoxZone}
          onFinishZone={props.onFinishZone}
          onClearZoneDraft={props.onClearZoneDraft}
          onSelectZone={props.onSelectZone}
          onUpdateZone={props.onUpdateZone}
          onDeleteZone={props.onDeleteZone}
        />
      ) : null}

      {showIconEditor && selectedIcon ? (
        <IconStampForm
          iconStamp={selectedIcon}
          onUpdateIconStamp={props.onUpdateIconStamp}
          onDeleteIconStamp={props.onDeleteIconStamp}
          onClosePanel={props.onClosePanel}
        />
      ) : null}

      <div
        style={{
          display: "flex",
          gap: "8px",
          justifyContent: "flex-end",
          marginTop: "14px",
          paddingTop: "10px",
          borderTop: "1px solid var(--color-border)"
        }}
      >
        <button
          type="button"
          className="btn btn-secondary"
          data-testid="editor-form-close"
          onClick={onClosePanel}
          style={{ fontSize: "0.84rem", padding: "8px 14px" }}
        >
          Close
        </button>
        <button
          type="button"
          className="btn btn-primary"
          data-testid="editor-form-save"
          onClick={onSaveAndClose}
          style={{ fontSize: "0.84rem", padding: "8px 16px" }}
        >
          Save &amp; Close
        </button>
      </div>
    </aside>
  );
}
