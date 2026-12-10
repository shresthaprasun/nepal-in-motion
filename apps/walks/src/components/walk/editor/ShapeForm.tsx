import type { MapShape, MapShapeRole, PolygonKind } from "@nepal-in-motion/shared";
import { TrashIcon } from "../../icons";
import { STAMP_ICON_OPTIONS } from "../mapIconRegistry";
import { IconPickerGrid } from "./IconPickerGrid";
import {
  fieldLabelStyle,
  inputStyle,
  SHAPE_COLORS,
  SHAPE_ROLES,
  type EditorTool
} from "./styles";

export interface ShapeFormProps {
  tool: EditorTool;
  shape: MapShape;
  draftShapePoints: [number, number][];
  onUndoShapePoint: () => void;
  onClearShapeDraft: () => void;
  onFinishLineStrip: () => void;
  onCloseShapeAsPolygon: () => void;
  onUpdateShape: (shapeId: string, patch: Partial<MapShape>) => void;
  onDeleteShape: (shapeId: string) => void;
}

export function ShapeForm({
  tool,
  shape,
  draftShapePoints,
  onUndoShapePoint,
  onClearShapeDraft,
  onFinishLineStrip,
  onCloseShapeAsPolygon,
  onUpdateShape,
  onDeleteShape
}: ShapeFormProps) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
      {tool === "draw_polyline" || tool === "draw_polygon" ? (
        <div
          data-testid="editor-shape-draft-box"
          style={{
            padding: "10px",
            borderRadius: "var(--radius-sm)",
            backgroundColor: "var(--color-bg-cream)",
            border: "1px solid var(--color-border-strong)",
            display: "flex",
            flexDirection: "column",
            gap: "8px"
          }}
        >
          <span
            data-testid="editor-shape-draft-count"
            style={{
              fontSize: "0.8rem",
              fontWeight: 700,
              color: "var(--color-ink)"
            }}
          >
            Drawing Shape ({draftShapePoints.length} point
            {draftShapePoints.length === 1 ? "" : "s"})
          </span>
          <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn btn-teal"
              data-testid="editor-shape-save-linestrip"
              disabled={draftShapePoints.length < 2}
              onClick={onFinishLineStrip}
              style={{ fontSize: "0.78rem", padding: "7px 10px" }}
            >
              Save Line Strip
            </button>
            <button
              type="button"
              className="btn btn-primary"
              data-testid="editor-shape-close-polygon"
              disabled={draftShapePoints.length < 3}
              onClick={onCloseShapeAsPolygon}
              style={{ fontSize: "0.78rem", padding: "7px 10px" }}
            >
              Close as Polygon
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={draftShapePoints.length === 0}
              onClick={onUndoShapePoint}
              style={{ fontSize: "0.78rem", padding: "7px 10px" }}
            >
              Undo
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={draftShapePoints.length === 0}
              onClick={onClearShapeDraft}
              style={{ fontSize: "0.78rem", padding: "7px 10px" }}
            >
              Clear
            </button>
          </div>
        </div>
      ) : null}

      <div
        data-testid="editor-selected-shape"
        style={{ display: "flex", flexDirection: "column", gap: "10px" }}
      >
        <label style={fieldLabelStyle}>
          <span>Label</span>
          <input
            type="text"
            data-testid="editor-shape-label"
            value={shape.label}
            onChange={(e) => onUpdateShape(shape.id, { label: e.target.value })}
            style={inputStyle}
          />
        </label>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
          <label style={fieldLabelStyle}>
            <span>Feature Role</span>
            <select
              data-testid="editor-shape-role"
              value={shape.role ?? (shape.polygonKind === "border" ? "border" : "zone")}
              onChange={(e) => {
                const role = e.target.value as MapShapeRole;
                const patch: Partial<MapShape> = { role };
                if (role === "border") patch.polygonKind = "border";
                if (
                  role === "zone" ||
                  role === "temple" ||
                  role === "restricted_zone"
                ) {
                  patch.polygonKind = "zone";
                }
                if (role === "river") patch.color = "#1F6E78";
                if (role === "temple") patch.color = "#D98A16";
                if (role === "restricted_zone") patch.color = "#9E2A2B";
                onUpdateShape(shape.id, patch);
              }}
              style={inputStyle}
            >
              {SHAPE_ROLES.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
            </select>
          </label>
          <label style={fieldLabelStyle}>
            <span>2.5D Elevation (m)</span>
            <input
              type="number"
              min={0}
              max={5000}
              value={shape.elevationMeters ?? 0}
              onChange={(e) =>
                onUpdateShape(shape.id, {
                  elevationMeters: Math.max(0, Number(e.target.value) || 0)
                })
              }
              style={inputStyle}
            />
          </label>
        </div>

        <div style={fieldLabelStyle}>
          <span>Geometry</span>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
            <button
              type="button"
              data-testid="editor-shape-geom-linestrip"
              aria-pressed={shape.geometry === "linestrip"}
              onClick={() => onUpdateShape(shape.id, { geometry: "linestrip" })}
              style={{
                minHeight: "36px",
                borderRadius: "var(--radius-sm)",
                border:
                  shape.geometry === "linestrip"
                    ? "2px solid var(--color-teal)"
                    : "1px solid var(--color-border-strong)",
                backgroundColor:
                  shape.geometry === "linestrip"
                    ? "var(--color-teal-soft)"
                    : "var(--color-bg-card)",
                fontSize: "0.78rem",
                fontWeight: 700
              }}
            >
              Open Line Strip
            </button>
            <button
              type="button"
              data-testid="editor-shape-geom-polygon"
              aria-pressed={shape.geometry === "polygon"}
              disabled={shape.points.length < 3}
              onClick={() =>
                onUpdateShape(shape.id, {
                  geometry: "polygon",
                  polygonKind: shape.polygonKind ?? "zone"
                })
              }
              style={{
                minHeight: "36px",
                borderRadius: "var(--radius-sm)",
                border:
                  shape.geometry === "polygon"
                    ? "2px solid var(--color-teal)"
                    : "1px solid var(--color-border-strong)",
                backgroundColor:
                  shape.geometry === "polygon"
                    ? "var(--color-teal-soft)"
                    : "var(--color-bg-card)",
                fontSize: "0.78rem",
                fontWeight: 700
              }}
            >
              Closed Polygon
            </button>
          </div>
        </div>

        {shape.geometry === "polygon" ? (
          <div style={fieldLabelStyle}>
            <span>Polygon Property</span>
            <div
              style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}
            >
              {(
                [
                  {
                    id: "border",
                    title: "Border",
                    sub: "Transparent inside · click edge"
                  },
                  {
                    id: "zone",
                    title: "Zone",
                    sub: "Colored fill · click anywhere"
                  }
                ] as Array<{ id: PolygonKind; title: string; sub: string }>
              ).map((opt) => {
                const active = (shape.polygonKind ?? "zone") === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`editor-shape-kind-${opt.id}`}
                    aria-pressed={active}
                    onClick={() =>
                      onUpdateShape(shape.id, { polygonKind: opt.id })
                    }
                    style={{
                      padding: "8px",
                      borderRadius: "var(--radius-sm)",
                      border: active
                        ? "2px solid var(--color-crimson)"
                        : "1px solid var(--color-border-strong)",
                      backgroundColor: active
                        ? "var(--color-crimson-soft)"
                        : "var(--color-bg-card)",
                      textAlign: "left",
                      display: "flex",
                      flexDirection: "column",
                      gap: "2px"
                    }}
                  >
                    <span style={{ fontSize: "0.8rem", fontWeight: 700 }}>
                      {opt.title}
                    </span>
                    <span
                      style={{
                        fontSize: "0.68rem",
                        color: "var(--color-ink-muted)"
                      }}
                    >
                      {opt.sub}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        <div style={fieldLabelStyle}>
          <span>Color</span>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              flexWrap: "wrap"
            }}
          >
            {SHAPE_COLORS.map((c) => {
              const active = shape.color.toLowerCase() === c.hex.toLowerCase();
              return (
                <button
                  key={c.hex}
                  type="button"
                  data-testid={`editor-shape-color-${c.name.toLowerCase()}`}
                  aria-label={c.name}
                  aria-pressed={active}
                  onClick={() => onUpdateShape(shape.id, { color: c.hex })}
                  style={{
                    width: "28px",
                    height: "28px",
                    borderRadius: "9999px",
                    backgroundColor: c.hex,
                    border: active ? "3px solid #1e1b18" : "2px solid #ffffff",
                    boxShadow: "0 1px 4px rgba(0,0,0,0.25)",
                    padding: 0
                  }}
                />
              );
            })}
            <input
              type="color"
              aria-label="Custom shape color"
              value={shape.color}
              onChange={(e) => onUpdateShape(shape.id, { color: e.target.value })}
              style={{
                width: "30px",
                height: "30px",
                border: "none",
                background: "transparent",
                padding: 0
              }}
            />
            <label
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "5px",
                fontSize: "0.78rem",
                color: "var(--color-ink)"
              }}
            >
              <input
                type="checkbox"
                checked={Boolean(shape.dashed)}
                onChange={(e) =>
                  onUpdateShape(shape.id, { dashed: e.target.checked })
                }
              />
              Dashed
            </label>
          </div>
        </div>

        <div style={fieldLabelStyle}>
          <span>Icon</span>
          <IconPickerGrid
            options={STAMP_ICON_OPTIONS}
            selectedId={shape.icon}
            allowNone
            testId="editor-shape-icon-picker"
            itemTestIdPrefix="editor-shape-icon"
            minColWidthPx={60}
            onSelect={(opt) =>
              onUpdateShape(shape.id, { icon: opt ? opt.id : undefined })
            }
          />
        </div>

        <label style={fieldLabelStyle}>
          <span>Description</span>
          <textarea
            rows={2}
            data-testid="editor-shape-description"
            value={shape.description ?? ""}
            onChange={(e) =>
              onUpdateShape(shape.id, { description: e.target.value })
            }
            style={inputStyle}
          />
        </label>

        <button
          type="button"
          className="btn btn-secondary"
          data-testid="editor-delete-shape"
          onClick={() => onDeleteShape(shape.id)}
          style={{
            fontSize: "0.8rem",
            color: "var(--color-crimson)",
            borderColor: "rgba(158, 42, 43, 0.35)"
          }}
        >
          <TrashIcon size={15} />
          <span>Delete Shape</span>
        </button>
      </div>
    </div>
  );
}
