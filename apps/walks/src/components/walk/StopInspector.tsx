import {
  AMENITY_CATEGORY_BY_ID,
  haversineMeters,
  type Amenity,
  type AmenityCategory,
  type Stop
} from "@nepal-in-motion/shared";
import { formatDuration } from "../../lib/audioEngine";
import type { GeoState } from "../../lib/geolocation";
import {
  CloseIcon,
  LockIcon,
  PauseIcon,
  PlayIcon,
  UnlockIcon,
  WarningIcon
} from "../icons";

export interface StopInspectorProps {
  stop: Stop | null;
  amenity: Amenity | null;
  isUnlocked: boolean;
  isPlayingCurrent: boolean;
  passPriceUsd: number;
  geoState: GeoState;
  onPlayStop: (stop: Stop) => void;
  onPauseAudio: () => void;
  onOpenPaywall: () => void;
  onClose: () => void;
}

function formatDistanceLabel(
  fromCoords: [number, number] | null,
  targetCoords: [number, number]
): string | null {
  if (!fromCoords) return null;
  const meters = Math.round(haversineMeters(fromCoords, targetCoords));
  if (!Number.isFinite(meters)) return null;
  if (meters >= 1000) {
    return `${(meters / 1000).toFixed(1)} km away`;
  }
  return `${meters} m away`;
}

function amenityCategoryLabel(category: AmenityCategory): string {
  return AMENITY_CATEGORY_BY_ID[category].singularLabel;
}

export function StopInspector({
  stop,
  amenity,
  isUnlocked,
  isPlayingCurrent,
  passPriceUsd,
  geoState,
  onPlayStop,
  onPauseAudio,
  onOpenPaywall,
  onClose
}: StopInspectorProps) {
  if (!stop && !amenity) return null;

  if (amenity) {
    const dist = formatDistanceLabel(geoState.coords, amenity.coords);
    return (
      <aside
        className="stop-inspector"
        data-testid="stop-inspector"
        aria-label={amenity.name}
      >
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: "12px",
            marginBottom: "10px"
          }}
        >
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                flexWrap: "wrap",
                marginBottom: "4px"
              }}
            >
              <span className="badge badge-teal">
                {amenityCategoryLabel(amenity.category)}
              </span>
              {amenity.isPartnerRecommended ? (
                <span className="badge badge-gold">Recommended</span>
              ) : null}
              {dist ? (
                <span
                  style={{
                    fontSize: "0.75rem",
                    color: "var(--color-ink-muted)",
                    fontWeight: 600
                  }}
                >
                  {dist}
                </span>
              ) : null}
            </div>
            <h2 style={{ fontSize: "1.125rem" }}>{amenity.name}</h2>
          </div>
          <button
            type="button"
            className="icon-btn"
            data-testid="close-inspector"
            onClick={onClose}
            aria-label="Close inspector"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        <p style={{ fontSize: "0.9375rem", marginBottom: "10px" }}>
          {amenity.description}
        </p>

        {amenity.hours ? (
          <p
            style={{
              fontSize: "0.85rem",
              color: "var(--color-ink-muted)",
              marginBottom: "6px"
            }}
          >
            <strong>Hours:</strong> {amenity.hours}
          </p>
        ) : null}

        {amenity.tip ? (
          <div
            style={{
              padding: "10px 12px",
              borderRadius: "var(--radius-sm)",
              backgroundColor: "var(--color-bg-cream)",
              border: "1px solid var(--color-border)",
              fontSize: "0.85rem"
            }}
          >
            <strong>Local Tip:</strong> {amenity.tip}
          </div>
        ) : null}
      </aside>
    );
  }

  if (!stop) return null;

  const canPlay = stop.isFree || isUnlocked;
  const dist = formatDistanceLabel(geoState.coords, stop.coords);

  return (
    <aside
      className="stop-inspector"
      data-testid="stop-inspector"
      aria-label={`Stop ${stop.order}: ${stop.title}`}
    >
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: "12px",
          marginBottom: "10px"
        }}
      >
        <div style={{ minWidth: 0 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              flexWrap: "wrap",
              marginBottom: "4px"
            }}
          >
            <span className="badge badge-teal">Stop #{stop.order}</span>
            {canPlay ? (
              <span className="badge badge-live">
                <UnlockIcon size={12} /> Free Audio
              </span>
            ) : (
              <span className="badge badge-gold">
                <LockIcon size={12} /> Pass Required
              </span>
            )}
            <span
              style={{
                fontSize: "0.75rem",
                color: "var(--color-ink-muted)",
                fontWeight: 600
              }}
            >
              {formatDuration(stop.durationSec)}
              {dist ? ` · ${dist}` : ""}
            </span>
          </div>
          <h2 style={{ fontSize: "1.125rem" }}>{stop.title}</h2>
        </div>

        <button
          type="button"
          className="icon-btn"
          data-testid="close-inspector"
          onClick={onClose}
          aria-label="Close stop inspector"
        >
          <CloseIcon size={18} />
        </button>
      </div>

      {stop.restrictedForNonHindus ? (
        <div
          role="note"
          style={{
            display: "flex",
            alignItems: "flex-start",
            gap: "8px",
            padding: "10px 12px",
            marginBottom: "10px",
            borderRadius: "var(--radius-sm)",
            backgroundColor: "var(--color-crimson-soft)",
            border: "1px solid rgba(158, 42, 43, 0.3)",
            color: "var(--color-crimson-dark)",
            fontSize: "0.85rem"
          }}
        >
          <WarningIcon size={18} style={{ flexShrink: 0, marginTop: "2px" }} />
          <div>
            <strong>Hindus Only Inner Sanctum:</strong>{" "}
            {stop.restrictedNotice ??
              "Entry into the inner sanctum courtyard is reserved for practicing Hindus."}
          </div>
        </div>
      ) : null}

      <div
        style={{
          padding: "10px 12px",
          marginBottom: "12px",
          borderRadius: "var(--radius-sm)",
          backgroundColor: "var(--color-gold-soft)",
          border: "1px solid rgba(217, 138, 22, 0.3)",
          fontSize: "0.85rem"
        }}
      >
        <strong>Etiquette Note:</strong> {stop.etiquetteNote}
      </div>

      {stop.highlights.length > 0 ? (
        <div style={{ marginBottom: "12px" }}>
          <h3
            style={{
              fontSize: "0.8125rem",
              textTransform: "uppercase",
              letterSpacing: "0.04em",
              color: "var(--color-ink-muted)",
              marginBottom: "6px",
              fontFamily: "var(--font-sans)"
            }}
          >
            What to Notice
          </h3>
          <ul
            style={{
              margin: 0,
              paddingLeft: "18px",
              fontSize: "0.875rem",
              display: "grid",
              gap: "4px"
            }}
          >
            {stop.highlights.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <div style={{ marginBottom: "14px" }}>
        <h3
          style={{
            fontSize: "0.8125rem",
            textTransform: "uppercase",
            letterSpacing: "0.04em",
            color: "var(--color-ink-muted)",
            marginBottom: "6px",
            fontFamily: "var(--font-sans)"
          }}
        >
          Audio Transcript
        </h3>
        <p style={{ fontSize: "0.9rem", color: "var(--color-ink)" }}>
          {stop.transcript}
        </p>
      </div>

      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
        {canPlay ? (
          isPlayingCurrent ? (
            <button
              type="button"
              className="btn btn-teal"
              style={{ width: "100%" }}
              onClick={onPauseAudio}
            >
              <PauseIcon size={18} />
              <span>Pause Stop</span>
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-teal"
              style={{ width: "100%" }}
              onClick={() => onPlayStop(stop)}
            >
              <PlayIcon size={18} />
              <span>Play Stop</span>
            </button>
          )
        ) : (
          <button
            type="button"
            className="btn btn-primary"
            style={{ width: "100%" }}
            onClick={onOpenPaywall}
          >
            <LockIcon size={18} />
            <span>Unlock Pass (${passPriceUsd.toFixed(2)})</span>
          </button>
        )}
      </div>
    </aside>
  );
}
