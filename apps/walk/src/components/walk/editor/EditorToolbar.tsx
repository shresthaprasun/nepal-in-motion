import type { ReactNode } from "react";
import type { StopIconType } from "@nepal-invites/shared";
import {
  CloseIcon,
  DownloadIcon,
  EditIcon,
  MountainIcon,
  PlusIcon,
  RouteIcon,
  ShareIcon,
  ShieldIcon,
  StarIcon,
  TrashIcon,
  TreeIcon
} from "../../icons";
import { renderHeritageIcon, STAMP_ICON_OPTIONS } from "../mapIconRegistry";
import type { EditorTool } from "./styles";

export interface EditorToolbarProps {
  editorMode: boolean;
  tool: EditorTool;
  activeStampIcon: StopIconType;
  relocatingStopId: string | null;
  hasUnsavedDraft: boolean;
  draftShapeCount: number;
  draftZoneCount: number;
  onSelectTool: (tool: EditorTool) => void;
  onSelectStampIcon: (icon: StopIconType) => void;
  onFinishLineStrip: () => void;
  onCloseShapeAsPolygon: () => void;
  onUndoShapePoint: () => void;
  onClearShapeDraft: () => void;
  onQuickBoxZone: () => void;
  onFinishZone: () => void;
  onUndoZonePoint: () => void;
  onClearZoneDraft: () => void;
  onOpenStudio: () => void;
  onExportJson: () => void;
  onResetDefaults: () => void;
}

const TOOL_ITEMS: Array<{
  id: EditorTool;
  label: string;
  renderIcon: () => ReactNode;
}> = [
  {
    id: "select",
    label: "Select & Move",
    renderIcon: () => <EditIcon size={20} />
  },
  {
    id: "add_spot",
    label: "Add Spot",
    renderIcon: () => <PlusIcon size={20} />
  },
  {
    id: "edit_route",
    label: "Edit Route",
    renderIcon: () => <RouteIcon size={20} />
  },
  {
    id: "draw_shape",
    label: "Trace Shape / Zone",
    renderIcon: () => <StarIcon size={20} />
  },
  {
    id: "add_icon",
    label: "Stamp Icons",
    renderIcon: () => <TreeIcon size={20} />
  },
  {
    id: "add_elevation",
    label: "2.5D Elevation",
    renderIcon: () => <MountainIcon size={20} />
  },
  {
    id: "add_restricted",
    label: "Restricted Zone",
    renderIcon: () => <ShieldIcon size={20} />
  }
];

export function EditorToolbar({
  editorMode,
  tool,
  activeStampIcon,
  relocatingStopId,
  hasUnsavedDraft,
  draftShapeCount,
  draftZoneCount,
  onSelectTool,
  onSelectStampIcon,
  onFinishLineStrip,
  onCloseShapeAsPolygon,
  onUndoShapePoint,
  onClearShapeDraft,
  onQuickBoxZone,
  onFinishZone,
  onUndoZonePoint,
  onClearZoneDraft,
  onOpenStudio,
  onExportJson,
  onResetDefaults
}: EditorToolbarProps) {
  return (
    <>
      {/* Floating Left-Hand Edit Controls (mirrors right-hand map controls) */}
      <div
        data-map-control="true"
        data-testid="editor-toolbar"
        data-editor-active={editorMode ? "true" : "false"}
        role="toolbar"
        aria-orientation="vertical"
        aria-label="Map editor tools"
        style={{
          position: "fixed",
          top: "50%",
          left: "10px",
          transform: "translateY(-50%)",
          zIndex: 25,
          display: "flex",
          flexDirection: "column",
          gap: "8px",
          maxHeight: "calc(100dvh - 190px)",
          overflowY: "auto",
          scrollbarWidth: "none",
          padding: "2px"
        }}
      >
        {TOOL_ITEMS.map((item) => {
          const active = editorMode && tool === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className="icon-btn"
              data-testid={`editor-tool-${item.id}`}
              aria-pressed={active}
              aria-label={item.label}
              title={item.label}
              onClick={() => onSelectTool(item.id)}
              style={
                active
                  ? {
                      backgroundColor: "var(--color-crimson)",
                      color: "#ffffff",
                      borderColor: "var(--color-crimson)"
                    }
                  : undefined
              }
            >
              {item.renderIcon()}
            </button>
          );
        })}

        <button
          type="button"
          className="icon-btn"
          data-testid="editor-studio-btn"
          aria-label="Share Edit Link / Add New Site"
          title="Share Edit Link / Add New Site"
          onClick={onOpenStudio}
          style={{
            color: "var(--color-crimson)"
          }}
        >
          <ShareIcon size={20} />
        </button>

        <button
          type="button"
          className="icon-btn"
          data-testid="editor-export-btn"
          aria-label="Export Map JSON"
          title="Export Map JSON"
          onClick={onExportJson}
          style={{
            color: "var(--color-teal-dark)"
          }}
        >
          <DownloadIcon size={20} />
        </button>

        {hasUnsavedDraft ? (
          <button
            type="button"
            className="icon-btn"
            data-testid="editor-reset-btn"
            aria-label="Reset Draft to Defaults"
            title="Reset Draft to Defaults"
            onClick={onResetDefaults}
            style={{
              color: "var(--color-crimson)",
              borderColor: "rgba(158, 42, 43, 0.4)"
            }}
          >
            <TrashIcon size={20} />
          </button>
        ) : null}
      </div>

      {/* Floating Left-Side Icon Stamp Picker Drawer */}
      {editorMode && tool === "add_icon" ? (
        <div
          data-map-control="true"
          data-testid="editor-stamp-palette"
          role="region"
          aria-label="Stamp icon picker"
          style={{
            position: "fixed",
            top: "50%",
            left: "62px",
            transform: "translateY(-50%)",
            width: "min(230px, calc(100vw - 124px))",
            maxHeight: "min(340px, calc(100dvh - 200px))",
            overflowY: "auto",
            zIndex: 27,
            backgroundColor: "rgba(255, 253, 249, 0.97)",
            border: "1px solid var(--color-border-strong)",
            borderRadius: "var(--radius-md)",
            boxShadow: "var(--shadow-lg)",
            padding: "10px",
            display: "flex",
            flexDirection: "column",
            gap: "8px"
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "8px",
              borderBottom: "1px solid var(--color-border)",
              paddingBottom: "6px"
            }}
          >
            <span
              style={{
                fontSize: "0.82rem",
                fontWeight: 800,
                color: "var(--color-ink)"
              }}
            >
              Stamp Icons
            </span>
            <button
              type="button"
              onClick={() => onSelectTool("select")}
              aria-label="Close stamp icon picker"
              style={{
                border: "none",
                background: "transparent",
                padding: "2px",
                color: "var(--color-ink-muted)",
                display: "inline-flex"
              }}
            >
              <CloseIcon size={15} />
            </button>
          </div>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "6px"
            }}
          >
            {STAMP_ICON_OPTIONS.map((opt) => {
              const active = activeStampIcon === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`editor-stamp-pick-${opt.id}`}
                  aria-pressed={active}
                  onClick={() => onSelectStampIcon(opt.id)}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
                    padding: "5px 9px",
                    borderRadius: "9999px",
                    border: active
                      ? "2px solid var(--color-crimson)"
                      : "1px solid var(--color-border-strong)",
                    backgroundColor: active
                      ? opt.defaultColor
                      : "var(--color-bg-card)",
                    color: active ? "#ffffff" : "var(--color-ink)",
                    fontSize: "0.74rem",
                    fontWeight: 700,
                    whiteSpace: "nowrap"
                  }}
                >
                  {renderHeritageIcon(opt.id, 14)}
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* Floating Left-Side Trace Shape Actions */}
      {editorMode && tool === "draw_shape" && draftShapeCount > 0 ? (
        <div
          data-map-control="true"
          data-testid="editor-inline-shape-actions"
          role="region"
          aria-label="Shape drawing actions"
          style={{
            position: "fixed",
            top: "50%",
            left: "62px",
            transform: "translateY(-50%)",
            zIndex: 27,
            backgroundColor: "rgba(255, 253, 249, 0.97)",
            border: "1px solid var(--color-border-strong)",
            borderRadius: "var(--radius-md)",
            boxShadow: "var(--shadow-lg)",
            padding: "10px",
            display: "flex",
            flexDirection: "column",
            gap: "6px",
            minWidth: "160px"
          }}
        >
          <span
            style={{
              fontSize: "0.78rem",
              fontWeight: 800,
              color: "var(--color-ink)"
            }}
          >
            Trace ({draftShapeCount} pts)
          </span>
          <button
            type="button"
            className="btn btn-teal"
            data-testid="editor-shape-save-linestrip"
            disabled={draftShapeCount < 2}
            onClick={onFinishLineStrip}
            style={{ fontSize: "0.74rem", padding: "6px 10px", minHeight: "34px" }}
          >
            Save Line Strip
          </button>
          <button
            type="button"
            className="btn btn-primary"
            data-testid="editor-shape-close-polygon"
            disabled={draftShapeCount < 3}
            onClick={onCloseShapeAsPolygon}
            style={{ fontSize: "0.74rem", padding: "6px 10px", minHeight: "34px" }}
          >
            Close as Polygon
          </button>
          <div style={{ display: "flex", gap: "6px" }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onUndoShapePoint}
              style={{ flex: 1, fontSize: "0.74rem", padding: "5px 8px", minHeight: "32px" }}
            >
              Undo
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClearShapeDraft}
              style={{ flex: 1, fontSize: "0.74rem", padding: "5px 8px", minHeight: "32px" }}
            >
              Clear
            </button>
          </div>
        </div>
      ) : null}

      {/* Floating Left-Side Restricted Zone Actions */}
      {editorMode && tool === "add_restricted" && draftZoneCount > 0 ? (
        <div
          data-map-control="true"
          role="region"
          aria-label="Restricted zone drawing actions"
          style={{
            position: "fixed",
            top: "50%",
            left: "62px",
            transform: "translateY(-50%)",
            zIndex: 27,
            backgroundColor: "rgba(255, 253, 249, 0.97)",
            border: "1px solid var(--color-border-strong)",
            borderRadius: "var(--radius-md)",
            boxShadow: "var(--shadow-lg)",
            padding: "10px",
            display: "flex",
            flexDirection: "column",
            gap: "6px",
            minWidth: "160px"
          }}
        >
          <span
            style={{
              fontSize: "0.78rem",
              fontWeight: 800,
              color: "var(--color-crimson-dark)"
            }}
          >
            Restricted ({draftZoneCount} pts)
          </span>
          <button
            type="button"
            className="btn btn-primary"
            data-testid="editor-zone-quick-box"
            onClick={onQuickBoxZone}
            style={{ fontSize: "0.74rem", padding: "6px 10px", minHeight: "34px" }}
          >
            Quick Box
          </button>
          <button
            type="button"
            className="btn btn-teal"
            data-testid="editor-zone-finish"
            disabled={draftZoneCount < 3}
            onClick={onFinishZone}
            style={{ fontSize: "0.74rem", padding: "6px 10px", minHeight: "34px" }}
          >
            Finish Zone
          </button>
          <div style={{ display: "flex", gap: "6px" }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onUndoZonePoint}
              style={{ flex: 1, fontSize: "0.74rem", padding: "5px 8px", minHeight: "32px" }}
            >
              Undo
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClearZoneDraft}
              style={{ flex: 1, fontSize: "0.74rem", padding: "5px 8px", minHeight: "32px" }}
            >
              Clear
            </button>
          </div>
        </div>
      ) : null}

      {/* Floating Relocate Spot Hint */}
      {editorMode && relocatingStopId ? (
        <div
          data-map-control="true"
          role="status"
          style={{
            position: "fixed",
            bottom: "16px",
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 28,
            padding: "8px 14px",
            borderRadius: "var(--radius-pill)",
            backgroundColor: "rgba(253, 243, 225, 0.96)",
            border: "1px solid var(--color-gold)",
            boxShadow: "var(--shadow-md)",
            fontSize: "0.78rem",
            color: "#7a4902",
            fontWeight: 700,
            whiteSpace: "nowrap"
          }}
        >
          Tap anywhere on the map to move the selected spot.
        </div>
      ) : null}
    </>
  );
}
