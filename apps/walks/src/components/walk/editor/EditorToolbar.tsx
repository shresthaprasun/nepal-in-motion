import { useState, type ReactNode } from "react";
import type { StopIconType } from "@nepal-in-motion/shared";
import {
  AnchorIcon,
  CloseIcon,
  CursorIcon,
  ListIcon,
  MapPinIcon,
  PlusIcon,
  PolygonIcon,
  PolylineIcon,
  SaveIcon,
  TrashIcon,
  TreeIcon,
  UndoIcon
} from "../../icons";
import { renderHeritageIcon, STAMP_ICON_OPTIONS } from "../mapIconRegistry";
import type { EditorTool } from "./styles";

export interface EditorToolbarProps {
  editorMode: boolean;
  tool: EditorTool;
  activeStampIcon: StopIconType;
  relocatingStopId: string | null;
  hasUnsavedDraft: boolean;
  canUndo: boolean;
  undoCount: number;
  isSaving: boolean;
  saveNotice: string | null;
  itemsListOpen: boolean;
  draftShapeCount: number;
  onSelectTool: (tool: EditorTool) => void;
  onSelectStampIcon: (icon: StopIconType) => void;
  onFinishLineStrip: () => void;
  onCloseShapeAsPolygon: (polygonKind?: "zone" | "border") => void;
  onUndoShapePoint: () => void;
  onClearShapeDraft: () => void;
  onUndo: () => void;
  onSaveToServer: () => void;
  onResetDefaults: () => void;
  onToggleItemsList: () => void;
}

const ADD_OPTIONS: Array<{
  id: Exclude<EditorTool, "select">;
  label: string;
  hint: string;
  renderIcon: () => ReactNode;
}> = [
  {
    id: "draw_polyline",
    label: "Polyline",
    hint: "Trace path or line",
    renderIcon: () => <PolylineIcon size={16} />
  },
  {
    id: "draw_polygon",
    label: "Polygon",
    hint: "Draw area or border",
    renderIcon: () => <PolygonIcon size={16} />
  },
  {
    id: "add_spot",
    label: "Spots",
    hint: "Place walk stop pin",
    renderIcon: () => <MapPinIcon size={16} />
  },
  {
    id: "add_anchor",
    label: "Anchors",
    hint: "Add route anchor node",
    renderIcon: () => <AnchorIcon size={16} />
  },
  {
    id: "add_icon",
    label: "Icons",
    hint: "Stamp map landmark",
    renderIcon: () => <TreeIcon size={16} />
  }
];

function isAddTool(tool: EditorTool): boolean {
  return tool !== "select";
}

export function EditorToolbar({
  editorMode,
  tool,
  activeStampIcon,
  relocatingStopId,
  hasUnsavedDraft,
  canUndo,
  undoCount,
  isSaving,
  saveNotice,
  itemsListOpen,
  draftShapeCount,
  onSelectTool,
  onSelectStampIcon,
  onFinishLineStrip,
  onCloseShapeAsPolygon,
  onUndoShapePoint,
  onClearShapeDraft,
  onUndo,
  onSaveToServer,
  onResetDefaults,
  onToggleItemsList
}: EditorToolbarProps) {
  const [addMenuOpen, setAddMenuOpen] = useState(false);

  const selectActive = editorMode && tool === "select";
  const addActive = addMenuOpen || (editorMode && isAddTool(tool));
  const canReset = hasUnsavedDraft || canUndo;

  const handleSelectClick = () => {
    setAddMenuOpen(false);
    onSelectTool("select");
  };

  const handleAddToggle = () => {
    setAddMenuOpen((prev) => !prev);
  };

  const handlePickAddOption = (optionId: Exclude<EditorTool, "select">) => {
    onSelectTool(optionId);
    if (optionId !== "add_icon") {
      setAddMenuOpen(false);
    }
  };

  return (
    <>
      {/* Floating Left-Hand Editor Toolbar: Select, Add, Undo, Save, Delete, List */}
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
        {/* 1. Select */}
        <button
          type="button"
          className="icon-btn"
          data-testid="editor-tool-select"
          aria-pressed={selectActive}
          aria-label="Select (border, area, spots, anchors, icons)"
          title="Select"
          onClick={handleSelectClick}
          style={
            selectActive
              ? {
                  backgroundColor: "var(--color-crimson)",
                  color: "#ffffff",
                  borderColor: "var(--color-crimson)"
                }
              : undefined
          }
        >
          <CursorIcon size={20} />
        </button>

        {/* 2. Add (expands to Polyline, Polygon, Spots, Anchors, Icons) */}
        <button
          type="button"
          className="icon-btn"
          data-testid="editor-tool-add"
          aria-pressed={addActive}
          aria-expanded={addMenuOpen}
          aria-label="Add (polyline, polygon, spots, anchors, icons)"
          title="Add"
          onClick={handleAddToggle}
          style={
            addActive
              ? {
                  backgroundColor: "var(--color-crimson)",
                  color: "#ffffff",
                  borderColor: "var(--color-crimson)"
                }
              : undefined
          }
        >
          <PlusIcon size={20} />
        </button>

        {/* 3. Undo */}
        <button
          type="button"
          className="icon-btn"
          data-testid="editor-undo-btn"
          disabled={!canUndo}
          aria-label={undoCount > 0 ? `Undo (${undoCount})` : "Undo"}
          title={undoCount > 0 ? `Undo (${undoCount})` : "Undo"}
          onClick={onUndo}
          style={{
            opacity: canUndo ? 1 : 0.45,
            cursor: canUndo ? "pointer" : "not-allowed"
          }}
        >
          <UndoIcon size={20} />
        </button>

        {/* 4. Save (saves to server & clears undo stack) */}
        <button
          type="button"
          className="icon-btn"
          data-testid="editor-save-btn"
          disabled={isSaving}
          aria-label={isSaving ? "Saving to server..." : "Save to server"}
          title={isSaving ? "Saving to server..." : "Save to server"}
          onClick={onSaveToServer}
          style={{
            color: "var(--color-teal-dark)",
            opacity: isSaving ? 0.6 : 1
          }}
        >
          <SaveIcon size={20} />
        </button>

        {/* 5. Delete (clears all unsaved changes) */}
        <button
          type="button"
          className="icon-btn"
          data-testid="editor-reset-btn"
          disabled={!canReset}
          aria-label="Clear all changes"
          title="Clear all changes"
          onClick={() => {
            setAddMenuOpen(false);
            onResetDefaults();
          }}
          style={{
            color: "var(--color-crimson)",
            borderColor: canReset
              ? "rgba(158, 42, 43, 0.4)"
              : undefined,
            opacity: canReset ? 1 : 0.45,
            cursor: canReset ? "pointer" : "not-allowed"
          }}
        >
          <TrashIcon size={20} />
        </button>

        {/* 6. List (lists 2D base image + all added items) */}
        <button
          type="button"
          className="icon-btn"
          data-testid="editor-list-btn"
          aria-pressed={itemsListOpen}
          aria-expanded={itemsListOpen}
          aria-label="List all items (2D base image & added items)"
          title="List items"
          onClick={() => {
            setAddMenuOpen(false);
            onToggleItemsList();
          }}
          style={
            itemsListOpen
              ? {
                  backgroundColor: "var(--color-teal)",
                  color: "#ffffff",
                  borderColor: "var(--color-teal-dark)"
                }
              : undefined
          }
        >
          <ListIcon size={20} />
        </button>
      </div>

      {/* Expandable Add Options Drawer */}
      {addMenuOpen ? (
        <div
          data-map-control="true"
          data-testid="editor-add-menu"
          role="region"
          aria-label="Add map item options"
          style={{
            position: "fixed",
            top: "50%",
            left: "62px",
            transform: "translateY(-50%)",
            width: "min(232px, calc(100vw - 124px))",
            maxHeight: "min(400px, calc(100dvh - 180px))",
            overflowY: "auto",
            zIndex: 27,
            backgroundColor: "rgba(255, 253, 249, 0.97)",
            border: "1px solid var(--color-border-strong)",
            borderRadius: "var(--radius-md)",
            boxShadow: "var(--shadow-lg)",
            padding: "10px",
            display: "flex",
            flexDirection: "column",
            gap: "6px"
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
              Add to Map
            </span>
            <button
              type="button"
              onClick={() => setAddMenuOpen(false)}
              aria-label="Close add menu"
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

          {ADD_OPTIONS.map((opt) => {
            const active = editorMode && tool === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                data-testid={`editor-tool-${opt.id}`}
                aria-pressed={active}
                onClick={() => handlePickAddOption(opt.id)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  width: "100%",
                  padding: "7px 9px",
                  borderRadius: "var(--radius-sm)",
                  border: active
                    ? "1.5px solid var(--color-crimson)"
                    : "1px solid var(--color-border)",
                  backgroundColor: active
                    ? "var(--color-crimson)"
                    : "var(--color-bg-card)",
                  color: active ? "#ffffff" : "var(--color-ink)",
                  textAlign: "left"
                }}
              >
                <span style={{ display: "inline-flex", flexShrink: 0 }}>
                  {opt.renderIcon()}
                </span>
                <span style={{ display: "flex", flexDirection: "column" }}>
                  <span style={{ fontSize: "0.8rem", fontWeight: 700 }}>
                    {opt.label}
                  </span>
                  <span
                    style={{
                      fontSize: "0.68rem",
                      opacity: active ? 0.88 : 0.72
                    }}
                  >
                    {opt.hint}
                  </span>
                </span>
              </button>
            );
          })}

          {/* Inline Stamp Icons Picker when Icons is selected */}
          {editorMode && tool === "add_icon" ? (
            <div
              data-testid="editor-stamp-palette"
              style={{
                marginTop: "4px",
                paddingTop: "8px",
                borderTop: "1px solid var(--color-border)",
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
                      padding: "4px 8px",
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
                      whiteSpace: "nowrap"
                    }}
                  >
                    {renderHeritageIcon(opt.id, 13)}
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Floating Left-Side Polyline / Polygon Drawing Actions */}
      {!addMenuOpen &&
      editorMode &&
      (tool === "draw_polyline" || tool === "draw_polygon") &&
      draftShapeCount > 0 ? (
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
            minWidth: "168px"
          }}
        >
          <span
            style={{
              fontSize: "0.78rem",
              fontWeight: 800,
              color: "var(--color-ink)"
            }}
          >
            {tool === "draw_polyline" ? "Polyline" : "Polygon"} ({draftShapeCount}{" "}
            pts)
          </span>

          {tool === "draw_polyline" ? (
            <button
              type="button"
              className="btn btn-teal"
              data-testid="editor-shape-save-linestrip"
              disabled={draftShapeCount < 2}
              onClick={onFinishLineStrip}
              style={{ fontSize: "0.74rem", padding: "6px 10px", minHeight: "34px" }}
            >
              Save Polyline
            </button>
          ) : (
            <>
              <button
                type="button"
                className="btn btn-primary"
                data-testid="editor-shape-close-polygon"
                disabled={draftShapeCount < 3}
                onClick={() => onCloseShapeAsPolygon("zone")}
                style={{ fontSize: "0.74rem", padding: "6px 10px", minHeight: "34px" }}
              >
                Save as Area
              </button>
              <button
                type="button"
                className="btn btn-teal"
                data-testid="editor-shape-close-border"
                disabled={draftShapeCount < 3}
                onClick={() => onCloseShapeAsPolygon("border")}
                style={{ fontSize: "0.74rem", padding: "6px 10px", minHeight: "34px" }}
              >
                Save as Border
              </button>
            </>
          )}

          <div style={{ display: "flex", gap: "6px" }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onUndoShapePoint}
              style={{ flex: 1, fontSize: "0.74rem", padding: "5px 8px", minHeight: "32px" }}
            >
              Undo Pt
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

      {/* Floating Relocate Spot or Save Status Pill */}
      {saveNotice || (editorMode && relocatingStopId) ? (
        <div
          data-map-control="true"
          data-testid="editor-status-toast"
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
          {saveNotice ?? "Tap anywhere on the map to move the selected spot."}
        </div>
      ) : null}
    </>
  );
}
