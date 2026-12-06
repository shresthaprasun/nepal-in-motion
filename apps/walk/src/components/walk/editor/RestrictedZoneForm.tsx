import type { RestrictedZone } from "@nepal-invites/shared";
import { TrashIcon } from "../../icons";
import { fieldLabelStyle, inputStyle, type EditorTool } from "./styles";

export interface RestrictedZoneFormProps {
  tool: EditorTool;
  selectedZone: RestrictedZone | null;
  restrictedZones: RestrictedZone[];
  draftZonePoints: [number, number][];
  onUndoZonePoint: () => void;
  onQuickBoxZone: () => void;
  onFinishZone: () => void;
  onClearZoneDraft: () => void;
  onSelectZone: (zone: RestrictedZone | null) => void;
  onUpdateZone: (zoneId: string, patch: Partial<RestrictedZone>) => void;
  onDeleteZone: (zoneId: string) => void;
}

export function RestrictedZoneForm({
  tool,
  selectedZone,
  restrictedZones,
  draftZonePoints,
  onUndoZonePoint,
  onQuickBoxZone,
  onFinishZone,
  onClearZoneDraft,
  onSelectZone,
  onUpdateZone,
  onDeleteZone
}: RestrictedZoneFormProps) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
      {tool === "add_restricted" ? (
        <div
          style={{
            padding: "10px",
            borderRadius: "var(--radius-sm)",
            backgroundColor: "var(--color-crimson-soft)",
            border: "1px solid rgba(158, 42, 43, 0.25)",
            display: "flex",
            flexDirection: "column",
            gap: "8px"
          }}
        >
          <span
            style={{
              fontSize: "0.8rem",
              fontWeight: 700,
              color: "var(--color-crimson-dark)"
            }}
          >
            New Restrictive Zone ({draftZonePoints.length} point
            {draftZonePoints.length === 1 ? "" : "s"} placed)
          </span>
          <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn btn-primary"
              data-testid="editor-zone-quick-box"
              disabled={draftZonePoints.length < 1}
              onClick={onQuickBoxZone}
              style={{ fontSize: "0.78rem", padding: "7px 10px" }}
            >
              Quick Box at Point
            </button>
            <button
              type="button"
              className="btn btn-teal"
              data-testid="editor-zone-finish"
              disabled={draftZonePoints.length < 3}
              onClick={onFinishZone}
              style={{ fontSize: "0.78rem", padding: "7px 10px" }}
            >
              Finish Polygon ({draftZonePoints.length})
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={draftZonePoints.length === 0}
              onClick={onUndoZonePoint}
              style={{ fontSize: "0.78rem", padding: "7px 10px" }}
            >
              Undo
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={draftZonePoints.length === 0}
              onClick={onClearZoneDraft}
              style={{ fontSize: "0.78rem", padding: "7px 10px" }}
            >
              Clear
            </button>
          </div>
        </div>
      ) : null}

      {selectedZone ? (
        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          <label style={fieldLabelStyle}>
            <span>Restricted Zone Label</span>
            <input
              type="text"
              data-testid="editor-zone-label"
              value={selectedZone.label}
              onChange={(e) =>
                onUpdateZone(selectedZone.id, { label: e.target.value })
              }
              style={inputStyle}
            />
          </label>
          <label style={fieldLabelStyle}>
            <span>Map Badge Text</span>
            <input
              type="text"
              data-testid="editor-zone-badge"
              value={selectedZone.badgeText}
              onChange={(e) =>
                onUpdateZone(selectedZone.id, { badgeText: e.target.value })
              }
              style={inputStyle}
            />
          </label>
          <label style={fieldLabelStyle}>
            <span>Restriction Description</span>
            <textarea
              rows={2}
              data-testid="editor-zone-description"
              value={selectedZone.description}
              onChange={(e) =>
                onUpdateZone(selectedZone.id, { description: e.target.value })
              }
              style={inputStyle}
            />
          </label>
          <button
            type="button"
            className="btn btn-secondary"
            data-testid="editor-delete-zone"
            onClick={() => onDeleteZone(selectedZone.id)}
            style={{
              fontSize: "0.8rem",
              color: "var(--color-crimson)",
              borderColor: "rgba(158, 42, 43, 0.35)"
            }}
          >
            <TrashIcon size={15} />
            <span>Delete Restricted Zone</span>
          </button>
        </div>
      ) : restrictedZones.length > 0 ? (
        <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
          <span
            style={{
              fontSize: "0.75rem",
              fontWeight: 700,
              color: "var(--color-ink-muted)"
            }}
          >
            Existing Restricted Spots ({restrictedZones.length})
          </span>
          {restrictedZones.map((zone) => (
            <button
              key={zone.id}
              type="button"
              onClick={() => onSelectZone(zone)}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "8px 10px",
                borderRadius: "var(--radius-sm)",
                border: "1px solid var(--color-border-strong)",
                backgroundColor: "var(--color-bg-card)",
                textAlign: "left",
                fontSize: "0.82rem",
                fontWeight: 600
              }}
            >
              <span>{zone.badgeText}</span>
              <span style={{ fontSize: "0.72rem", color: "var(--color-crimson)" }}>
                Edit
              </span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
