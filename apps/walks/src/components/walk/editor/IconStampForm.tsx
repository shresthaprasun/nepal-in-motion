import type { MapIconStamp } from "@nepal-in-motion/shared";
import { TrashIcon } from "../../icons";
import { STAMP_ICON_OPTIONS } from "../mapIconRegistry";
import { IconPickerGrid } from "./IconPickerGrid";
import { fieldLabelStyle, inputStyle } from "./styles";

export interface IconStampFormProps {
  iconStamp: MapIconStamp;
  onUpdateIconStamp: (iconId: string, patch: Partial<MapIconStamp>) => void;
  onDeleteIconStamp: (iconId: string) => void;
  onClosePanel: () => void;
}

export function IconStampForm({
  iconStamp,
  onUpdateIconStamp,
  onDeleteIconStamp,
  onClosePanel
}: IconStampFormProps) {
  return (
    <div
      data-testid="editor-selected-icon"
      style={{ display: "flex", flexDirection: "column", gap: "10px" }}
    >
      <label style={fieldLabelStyle}>
        <span>Icon Label</span>
        <input
          type="text"
          data-testid="editor-stamp-label"
          value={iconStamp.label}
          onChange={(e) =>
            onUpdateIconStamp(iconStamp.id, { label: e.target.value })
          }
          style={inputStyle}
        />
      </label>

      <div style={fieldLabelStyle}>
        <span>Icon Type</span>
        <IconPickerGrid
          options={STAMP_ICON_OPTIONS}
          selectedId={iconStamp.icon}
          minColWidthPx={60}
          onSelect={(opt) => {
            if (opt) {
              onUpdateIconStamp(iconStamp.id, {
                icon: opt.id,
                color: opt.defaultColor
              });
            }
          }}
        />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
        <label style={fieldLabelStyle}>
          <span>Rotation ({iconStamp.rotationDeg}°)</span>
          <input
            type="range"
            data-testid="editor-stamp-rotation"
            min={0}
            max={360}
            step={15}
            value={iconStamp.rotationDeg}
            onChange={(e) =>
              onUpdateIconStamp(iconStamp.id, {
                rotationDeg: Number(e.target.value)
              })
            }
          />
        </label>
        <label style={fieldLabelStyle}>
          <span>Scale ({(iconStamp.scale ?? 1).toFixed(1)}x)</span>
          <input
            type="range"
            min={0.6}
            max={2}
            step={0.1}
            value={iconStamp.scale ?? 1}
            onChange={(e) =>
              onUpdateIconStamp(iconStamp.id, {
                scale: Number(e.target.value)
              })
            }
          />
        </label>
      </div>

      <button
        type="button"
        className="btn btn-secondary"
        data-testid="editor-delete-icon"
        onClick={() => {
          onDeleteIconStamp(iconStamp.id);
          onClosePanel();
        }}
        style={{
          fontSize: "0.8rem",
          color: "var(--color-crimson)",
          borderColor: "rgba(158, 42, 43, 0.35)"
        }}
      >
        <TrashIcon size={15} />
        <span>Delete Icon</span>
      </button>
    </div>
  );
}
