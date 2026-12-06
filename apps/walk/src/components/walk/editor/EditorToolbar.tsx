import type { ReactNode } from "react";
import type { StopIconType } from "@nepal-invites/shared";
import {
  DownloadIcon,
  EditIcon,
  MountainIcon,
  PlusIcon,
  RouteIcon,
  ShareIcon,
  ShieldIcon,
  StarIcon,
  TreeIcon
} from "../../icons";
import { renderHeritageIcon, STAMP_ICON_OPTIONS } from "../mapIconRegistry";
import type { EditorTool } from "./styles";

export interface EditorToolbarProps {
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
  { id: "select", label: "Select", renderIcon: () => <EditIcon size={14} /> },
  { id: "add_spot", label: "Spot", renderIcon: () => <PlusIcon size={14} /> },
  { id: "edit_route", label: "Route", renderIcon: () => <RouteIcon size={14} /> },
  { id: "draw_shape", label: "Trace", renderIcon: () => <StarIcon size={14} /> },
  { id: "add_icon", label: "Icons", renderIcon: () => <TreeIcon size={14} /> },
  {
    id: "add_elevation",
    label: "2.5D Elev",
    renderIcon: () => <MountainIcon size={14} />
  },
  {
    id: "add_restricted",
    label: "Restricted",
    renderIcon: () => <ShieldIcon size={14} />
  }
];

export function EditorToolbar({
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
    <div
      data-testid="editor-toolbar"
      role="toolbar"
      aria-label="Map editor tools"
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "5px",
        padding: "6px 8px",
        borderRadius: "var(--radius-md)",
        backgroundColor: "rgba(253, 243, 225, 0.92)",
        backdropFilter: "blur(8px)",
        WebkitBackdropFilter: "blur(8px)",
        border: "1px solid rgba(217, 138, 22, 0.4)",
        boxShadow: "var(--shadow-sm)",
        pointerEvents: "auto"
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "6px",
          overflowX: "auto",
          scrollbarWidth: "none"
        }}
      >
        {TOOL_ITEMS.map((item) => {
          const active = tool === item.id;
          return (
            <button
              key={item.id}
              type="button"
              data-testid={`editor-tool-${item.id}`}
              aria-pressed={active}
              onClick={() => onSelectTool(item.id)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "5px",
                minHeight: "36px",
                padding: "6px 10px",
                borderRadius: "9999px",
                border: active
                  ? "1.5px solid var(--color-crimson)"
                  : "1px solid var(--color-border-strong)",
                backgroundColor: active
                  ? "var(--color-crimson)"
                  : "var(--color-bg-card)",
                color: active ? "#ffffff" : "var(--color-ink)",
                fontSize: "0.78rem",
                fontWeight: 700,
                whiteSpace: "nowrap",
                flexShrink: 0
              }}
            >
              {item.renderIcon()}
              <span>{item.label}</span>
            </button>
          );
        })}

        <div style={{ flex: 1 }} />

        <button
          type="button"
          data-testid="editor-studio-btn"
          onClick={onOpenStudio}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "4px",
            minHeight: "36px",
            padding: "6px 10px",
            borderRadius: "9999px",
            border: "1px solid var(--color-crimson)",
            backgroundColor: "var(--color-bg-card)",
            color: "var(--color-crimson)",
            fontSize: "0.76rem",
            fontWeight: 700,
            whiteSpace: "nowrap",
            flexShrink: 0
          }}
        >
          <ShareIcon size={14} />
          <span>Share / New Site</span>
        </button>

        <button
          type="button"
          data-testid="editor-export-btn"
          onClick={onExportJson}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "4px",
            minHeight: "36px",
            padding: "6px 10px",
            borderRadius: "9999px",
            border: "1px solid var(--color-teal)",
            backgroundColor: "var(--color-bg-card)",
            color: "var(--color-teal-dark)",
            fontSize: "0.76rem",
            fontWeight: 700,
            whiteSpace: "nowrap",
            flexShrink: 0
          }}
        >
          <DownloadIcon size={14} />
          <span>Export</span>
        </button>

        {hasUnsavedDraft ? (
          <button
            type="button"
            data-testid="editor-reset-btn"
            onClick={onResetDefaults}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "4px",
              minHeight: "36px",
              padding: "6px 10px",
              borderRadius: "9999px",
              border: "1px solid rgba(158, 42, 43, 0.35)",
              backgroundColor: "var(--color-bg-card)",
              color: "var(--color-crimson)",
              fontSize: "0.76rem",
              fontWeight: 700,
              whiteSpace: "nowrap",
              flexShrink: 0
            }}
          >
            <span>Reset</span>
          </button>
        ) : null}
      </div>

      {/* Non-blocking inline Icon Stamp Picker when Icons tool is active */}
      {tool === "add_icon" ? (
        <div
          data-testid="editor-stamp-palette"
          style={{
            display: "flex",
            gap: "6px",
            overflowX: "auto",
            scrollbarWidth: "none",
            paddingBottom: "2px"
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
                  padding: "4px 9px",
                  borderRadius: "9999px",
                  border: active
                    ? "2px solid var(--color-crimson)"
                    : "1px solid var(--color-border-strong)",
                  backgroundColor: active
                    ? opt.defaultColor
                    : "var(--color-bg-card)",
                  color: active ? "#ffffff" : "var(--color-ink)",
                  fontSize: "0.72rem",
                  fontWeight: 700,
                  whiteSpace: "nowrap",
                  flexShrink: 0
                }}
              >
                {renderHeritageIcon(opt.id, 14)}
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      ) : null}

      {/* Non-blocking inline Trace / Restricted action pills */}
      {tool === "draw_shape" && draftShapeCount > 0 ? (
        <div
          data-testid="editor-inline-shape-actions"
          style={{
            display: "flex",
            gap: "6px",
            flexWrap: "wrap",
            alignItems: "center"
          }}
        >
          <span
            style={{
              fontSize: "0.74rem",
              fontWeight: 700,
              color: "var(--color-ink)"
            }}
          >
            {draftShapeCount} pts:
          </span>
          <button
            type="button"
            className="btn btn-teal"
            data-testid="editor-shape-save-linestrip"
            disabled={draftShapeCount < 2}
            onClick={onFinishLineStrip}
            style={{ fontSize: "0.72rem", padding: "4px 9px", minHeight: "30px" }}
          >
            Save Line Strip
          </button>
          <button
            type="button"
            className="btn btn-primary"
            data-testid="editor-shape-close-polygon"
            disabled={draftShapeCount < 3}
            onClick={onCloseShapeAsPolygon}
            style={{ fontSize: "0.72rem", padding: "4px 9px", minHeight: "30px" }}
          >
            Close as Polygon
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onUndoShapePoint}
            style={{ fontSize: "0.72rem", padding: "4px 8px", minHeight: "30px" }}
          >
            Undo
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onClearShapeDraft}
            style={{ fontSize: "0.72rem", padding: "4px 8px", minHeight: "30px" }}
          >
            Clear
          </button>
        </div>
      ) : null}

      {tool === "add_restricted" && draftZoneCount > 0 ? (
        <div
          style={{
            display: "flex",
            gap: "6px",
            flexWrap: "wrap",
            alignItems: "center"
          }}
        >
          <span
            style={{
              fontSize: "0.74rem",
              fontWeight: 700,
              color: "var(--color-crimson-dark)"
            }}
          >
            {draftZoneCount} pts:
          </span>
          <button
            type="button"
            className="btn btn-primary"
            data-testid="editor-zone-quick-box"
            onClick={onQuickBoxZone}
            style={{ fontSize: "0.72rem", padding: "4px 9px", minHeight: "30px" }}
          >
            Quick Box
          </button>
          <button
            type="button"
            className="btn btn-teal"
            data-testid="editor-zone-finish"
            disabled={draftZoneCount < 3}
            onClick={onFinishZone}
            style={{ fontSize: "0.72rem", padding: "4px 9px", minHeight: "30px" }}
          >
            Finish Zone
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onUndoZonePoint}
            style={{ fontSize: "0.72rem", padding: "4px 8px", minHeight: "30px" }}
          >
            Undo
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onClearZoneDraft}
            style={{ fontSize: "0.72rem", padding: "4px 8px", minHeight: "30px" }}
          >
            Clear
          </button>
        </div>
      ) : null}

      {relocatingStopId ? (
        <p
          style={{
            margin: 0,
            fontSize: "0.72rem",
            color: "#7a4902",
            fontWeight: 700
          }}
        >
          Tap anywhere on the map to move the selected spot.
        </p>
      ) : null}
    </div>
  );
}
