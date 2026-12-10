import { useRef, type ChangeEvent } from "react";
import type { Stop, WalkMode } from "@nepal-in-motion/shared";
import { TrashIcon } from "../../icons";
import { MAP_ICON_OPTIONS } from "../mapIconRegistry";
import { IconPickerGrid } from "./IconPickerGrid";
import { fieldLabelStyle, inputStyle } from "./styles";

export interface StopFormProps {
  stop: Stop;
  relocatingStopId: string | null;
  onUpdateStop: (stopId: string, patch: Partial<Stop>) => void;
  onDeleteStop: (stopId: string) => void;
  onToggleRelocateStop: (stopId: string) => void;
  onToggleStopMode: (stopId: string, targetMode: WalkMode) => void;
}

export function StopForm({
  stop,
  relocatingStopId,
  onUpdateStop,
  onDeleteStop,
  onToggleRelocateStop,
  onToggleStopMode
}: StopFormProps) {
  const audioInputRef = useRef<HTMLInputElement | null>(null);

  const handleAudioFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const blobUrl = URL.createObjectURL(file);
    onUpdateStop(stop.id, {
      audioUrl: blobUrl,
      audioFileName: file.name
    });

    const probe = new Audio();
    probe.preload = "metadata";
    probe.src = blobUrl;
    probe.onloadedmetadata = () => {
      if (Number.isFinite(probe.duration) && probe.duration > 0) {
        onUpdateStop(stop.id, {
          durationSec: Math.round(probe.duration)
        });
      }
    };
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
      <label style={fieldLabelStyle}>
        <span>Spot Title</span>
        <input
          type="text"
          data-testid="editor-stop-title"
          value={stop.title}
          onChange={(e) => onUpdateStop(stop.id, { title: e.target.value })}
          style={inputStyle}
        />
      </label>

      <div style={fieldLabelStyle}>
        <span>Spot Icon</span>
        <IconPickerGrid
          options={MAP_ICON_OPTIONS}
          selectedId={stop.icon ?? "number"}
          orderNumber={stop.order}
          testId="editor-icon-picker"
          itemTestIdPrefix="editor-icon"
          minColWidthPx={64}
          onSelect={(opt) => {
            if (opt) onUpdateStop(stop.id, { icon: opt.id });
          }}
        />
      </div>

      <label style={fieldLabelStyle}>
        <span>Description / Audio Story</span>
        <textarea
          rows={3}
          data-testid="editor-stop-description"
          value={stop.description ?? stop.transcript}
          onChange={(e) =>
            onUpdateStop(stop.id, {
              description: e.target.value,
              transcript: e.target.value
            })
          }
          style={{ ...inputStyle, resize: "vertical" }}
        />
      </label>

      <label style={fieldLabelStyle}>
        <span>Etiquette Note</span>
        <input
          type="text"
          data-testid="editor-stop-etiquette"
          value={stop.etiquetteNote}
          onChange={(e) =>
            onUpdateStop(stop.id, { etiquetteNote: e.target.value })
          }
          style={inputStyle}
        />
      </label>

      <div style={fieldLabelStyle}>
        <span>Audio File</span>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <input
            ref={audioInputRef}
            type="file"
            accept="audio/*"
            data-testid="editor-audio-file-input"
            onChange={handleAudioFileChange}
            style={{ display: "none" }}
          />
          <button
            type="button"
            className="btn btn-secondary"
            data-testid="editor-audio-upload-btn"
            onClick={() => audioInputRef.current?.click()}
            style={{ fontSize: "0.8rem", padding: "8px 12px" }}
          >
            Choose Audio File
          </button>
          <input
            type="text"
            data-testid="editor-audio-url"
            value={stop.audioFileName ?? stop.audioUrl}
            onChange={(e) =>
              onUpdateStop(stop.id, {
                audioUrl: e.target.value,
                audioFileName: undefined
              })
            }
            placeholder="/sites/pashupati/audio/..."
            style={{ ...inputStyle, flex: 1, minWidth: "160px" }}
          />
        </div>
      </div>

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "12px",
          fontSize: "0.8rem",
          fontWeight: 600
        }}
      >
        <label style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
          <input
            type="checkbox"
            checked={stop.modes.includes("sightseeing")}
            onChange={() => onToggleStopMode(stop.id, "sightseeing")}
          />
          Sightseeing
        </label>
        <label style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
          <input
            type="checkbox"
            checked={stop.modes.includes("worship")}
            onChange={() => onToggleStopMode(stop.id, "worship")}
          />
          Worship
        </label>
        <label style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
          <input
            type="checkbox"
            checked={stop.isFree}
            onChange={(e) => onUpdateStop(stop.id, { isFree: e.target.checked })}
          />
          Free Preview
        </label>
        <label
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            color: "var(--color-crimson)"
          }}
        >
          <input
            type="checkbox"
            data-testid="editor-stop-restricted"
            checked={stop.restrictedForNonHindus}
            onChange={(e) =>
              onUpdateStop(stop.id, {
                restrictedForNonHindus: e.target.checked,
                restrictedNotice:
                  e.target.checked && !stop.restrictedNotice
                    ? "Restricted spot: please respect local access boundaries."
                    : stop.restrictedNotice
              })
            }
          />
          Restrictive Spot
        </label>
      </div>

      {stop.restrictedForNonHindus ? (
        <label style={fieldLabelStyle}>
          <span>Restriction Notice</span>
          <input
            type="text"
            data-testid="editor-stop-restricted-notice"
            value={stop.restrictedNotice ?? ""}
            onChange={(e) =>
              onUpdateStop(stop.id, { restrictedNotice: e.target.value })
            }
            style={inputStyle}
          />
        </label>
      ) : null}

      <div
        style={{
          display: "flex",
          gap: "8px",
          flexWrap: "wrap",
          paddingTop: "4px"
        }}
      >
        <button
          type="button"
          className="btn btn-secondary"
          data-testid="editor-relocate-stop"
          onClick={() => onToggleRelocateStop(stop.id)}
          style={{
            flex: 1,
            fontSize: "0.82rem",
            backgroundColor:
              relocatingStopId === stop.id ? "var(--color-gold-soft)" : undefined
          }}
        >
          {relocatingStopId === stop.id
            ? "Tap Map to Place..."
            : "Move Spot on Map"}
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          data-testid="editor-delete-stop"
          onClick={() => onDeleteStop(stop.id)}
          style={{
            fontSize: "0.82rem",
            color: "var(--color-crimson)",
            borderColor: "rgba(158, 42, 43, 0.35)"
          }}
        >
          <TrashIcon size={15} />
          <span>Delete</span>
        </button>
      </div>
    </div>
  );
}
