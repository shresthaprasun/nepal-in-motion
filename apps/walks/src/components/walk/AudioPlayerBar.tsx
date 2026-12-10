import type { Stop } from "@nepal-in-motion/shared";
import { formatDuration, type AudioEngineState } from "../../lib/audioEngine";
import {
  BookOpenIcon,
  LockIcon,
  NextTrackIcon,
  PauseIcon,
  PlayIcon,
  PrevTrackIcon,
  SkipBack15Icon,
  SkipForward15Icon
} from "../icons";

export interface AudioPlayerBarProps {
  audioState: AudioEngineState;
  displayStop: Stop | null;
  isUnlocked: boolean;
  hasPrev: boolean;
  hasNext: boolean;
  isTranscriptOpen: boolean;
  onPlayPause: () => void;
  onSeekTo: (seconds: number) => void;
  onSeekBy: (delta: number) => void;
  onPrev: () => void;
  onNext: () => void;
  onToggleTranscript: () => void;
}

export function AudioPlayerBar({
  audioState,
  displayStop,
  isUnlocked,
  hasPrev,
  hasNext,
  isTranscriptOpen,
  onPlayPause,
  onSeekTo,
  onSeekBy,
  onPrev,
  onNext,
  onToggleTranscript
}: AudioPlayerBarProps) {
  const stop = audioState.activeStop ?? displayStop;
  const duration =
    audioState.duration > 0 ? audioState.duration : stop?.durationSec ?? 0;
  const currentTime = Math.min(audioState.currentTime, duration || 0);
  const isLocked = stop ? !stop.isFree && !isUnlocked : false;

  return (
    <footer
      className="audio-player-bar"
      data-testid="audio-player-bar"
      aria-label="Audio walk player"
    >
      {/* Top Row: Stop Title, Seek Slider & Time */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "8px",
          minWidth: 0,
          width: "100%"
        }}
      >
        <div
          style={{
            fontSize: "0.8125rem",
            fontWeight: 700,
            minWidth: 0,
            flex: "1 1 110px",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap"
          }}
          title={stop ? `#${stop.order} ${stop.title}` : "Select a stop"}
        >
          {stop ? `#${stop.order} ${stop.title}` : "Select a stop to listen"}
        </div>

        <input
          type="range"
          data-testid="audio-seek"
          aria-label="Seek audio position"
          min={0}
          max={Math.max(1, Math.floor(duration))}
          step={1}
          value={Math.floor(currentTime)}
          disabled={!stop}
          onChange={(e) => onSeekTo(Number(e.target.value))}
          style={{
            flex: "1 1 70px",
            minWidth: "60px",
            accentColor: "var(--color-gold)",
            cursor: "pointer"
          }}
        />

        <span
          data-testid="audio-time"
          style={{
            fontSize: "0.75rem",
            fontVariantNumeric: "tabular-nums",
            color: "#e6dfd1",
            whiteSpace: "nowrap",
            flexShrink: 0
          }}
        >
          {formatDuration(currentTime)} / {formatDuration(duration)}
        </span>
      </div>

      {/* Bottom Row: Touch-Friendly Transport Controls (>= 44x44px) */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "4px",
          width: "100%"
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
          <button
            type="button"
            data-testid="audio-prev"
            onClick={onPrev}
            disabled={!hasPrev}
            aria-label="Previous stop"
            style={{
              minWidth: "44px",
              minHeight: "44px",
              borderRadius: "10px",
              border: "1px solid rgba(255,255,255,0.18)",
              backgroundColor: "rgba(255,255,255,0.08)",
              color: "#ffffff",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              opacity: hasPrev ? 1 : 0.45
            }}
          >
            <PrevTrackIcon size={18} />
          </button>

          <button
            type="button"
            data-testid="audio-back-15"
            onClick={() => onSeekBy(-15)}
            disabled={!stop}
            aria-label="Rewind 15 seconds"
            style={{
              minWidth: "44px",
              minHeight: "44px",
              borderRadius: "10px",
              border: "1px solid rgba(255,255,255,0.18)",
              backgroundColor: "rgba(255,255,255,0.08)",
              color: "#ffffff",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center"
            }}
          >
            <SkipBack15Icon size={19} />
          </button>

          <button
            type="button"
            data-testid="audio-play-pause"
            onClick={onPlayPause}
            disabled={!stop}
            aria-label={
              isLocked
                ? "Unlock pass to play stop"
                : audioState.isPlaying
                  ? "Pause audio"
                  : "Play audio"
            }
            style={{
              minWidth: "48px",
              minHeight: "44px",
              borderRadius: "12px",
              border: "none",
              backgroundColor: isLocked
                ? "var(--color-gold)"
                : "var(--color-crimson)",
              color: "#ffffff",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center"
            }}
          >
            {isLocked ? (
              <LockIcon size={18} />
            ) : audioState.isPlaying ? (
              <PauseIcon size={20} />
            ) : (
              <PlayIcon size={20} />
            )}
          </button>

          <button
            type="button"
            data-testid="audio-fwd-15"
            onClick={() => onSeekBy(15)}
            disabled={!stop}
            aria-label="Forward 15 seconds"
            style={{
              minWidth: "44px",
              minHeight: "44px",
              borderRadius: "10px",
              border: "1px solid rgba(255,255,255,0.18)",
              backgroundColor: "rgba(255,255,255,0.08)",
              color: "#ffffff",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center"
            }}
          >
            <SkipForward15Icon size={19} />
          </button>

          <button
            type="button"
            data-testid="audio-next"
            onClick={onNext}
            disabled={!hasNext}
            aria-label="Next stop"
            style={{
              minWidth: "44px",
              minHeight: "44px",
              borderRadius: "10px",
              border: "1px solid rgba(255,255,255,0.18)",
              backgroundColor: "rgba(255,255,255,0.08)",
              color: "#ffffff",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              opacity: hasNext ? 1 : 0.45
            }}
          >
            <NextTrackIcon size={18} />
          </button>
        </div>

        <button
          type="button"
          data-testid="audio-transcript-toggle"
          aria-pressed={isTranscriptOpen}
          onClick={onToggleTranscript}
          disabled={!stop}
          style={{
            minHeight: "44px",
            padding: "0 10px",
            borderRadius: "10px",
            border: "1px solid rgba(255,255,255,0.22)",
            backgroundColor: isTranscriptOpen
              ? "var(--color-teal)"
              : "rgba(255,255,255,0.1)",
            color: "#ffffff",
            fontSize: "0.78rem",
            fontWeight: 600,
            display: "inline-flex",
            alignItems: "center",
            gap: "5px",
            whiteSpace: "nowrap"
          }}
        >
          <BookOpenIcon size={15} />
          <span>Transcript</span>
        </button>
      </div>
    </footer>
  );
}
