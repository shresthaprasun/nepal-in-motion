import { useCallback, useEffect, useRef, useState } from "react";
import type { Stop } from "@nepal-in-motion/shared";

export interface AudioEngineState {
  activeStop: Stop | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  isLoading: boolean;
  error: string | null;
}

export interface AudioEngineOptions {
  siteName?: string;
  onPrevStop?: () => void;
  onNextStop?: () => void;
}

export interface AudioEngineControls {
  state: AudioEngineState;
  loadStop: (stop: Stop, autoplay?: boolean) => Promise<void>;
  play: () => Promise<void>;
  pause: () => void;
  togglePlay: () => Promise<void>;
  seekTo: (seconds: number) => void;
  seekBy: (deltaSeconds: number) => void;
  stopPlayback: () => void;
}

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) {
    return "0:00";
  }
  const rounded = Math.floor(seconds);
  const mins = Math.floor(rounded / 60);
  const secs = rounded % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

function updateMediaSessionMetadata(stop: Stop, siteName?: string): void {
  if (typeof navigator === "undefined" || !("mediaSession" in navigator)) {
    return;
  }
  try {
    if (typeof MediaMetadata !== "undefined") {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: stop.title,
        artist: siteName || "Nepal Heritage Walk",
        album: `Stop #${stop.order}`,
        artwork: [
          {
            src: "/icons/icon-192.png",
            sizes: "192x192",
            type: "image/png"
          },
          {
            src: "/icons/icon-512.png",
            sizes: "512x512",
            type: "image/png"
          }
        ]
      });
    }
  } catch {
    // Ignore unsupported MediaMetadata environments
  }
}

function updateMediaSessionPosition(audio: HTMLAudioElement): void {
  if (typeof navigator === "undefined" || !("mediaSession" in navigator)) {
    return;
  }
  const duration = audio.duration;
  if (!Number.isFinite(duration) || duration <= 0) {
    return;
  }
  const rawPos = Number.isFinite(audio.currentTime) ? audio.currentTime : 0;
  const position = Math.min(Math.max(0, rawPos), duration);
  const playbackRate =
    Number.isFinite(audio.playbackRate) && audio.playbackRate > 0
      ? audio.playbackRate
      : 1;
  try {
    navigator.mediaSession.setPositionState?.({
      duration,
      playbackRate,
      position
    });
  } catch {
    // Ignore MediaSession setPositionState errors
  }
}

export function useAudioEngine(
  options: AudioEngineOptions = {}
): AudioEngineControls {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const activeStopRef = useRef<Stop | null>(null);
  const optionsRef = useRef(options);
  optionsRef.current = options;

  const [state, setState] = useState<AudioEngineState>({
    activeStop: null,
    isPlaying: false,
    currentTime: 0,
    duration: 0,
    isLoading: false,
    error: null
  });

  const ensureAudio = useCallback((): HTMLAudioElement | null => {
    if (typeof window === "undefined") return null;
    if (!audioRef.current) {
      const el = new Audio();
      el.preload = "metadata";
      audioRef.current = el;
    }
    return audioRef.current;
  }, []);

  const safePlay = useCallback(async (audio: HTMLAudioElement): Promise<void> => {
    try {
      await audio.play();
      setState((prev) => ({ ...prev, isPlaying: true, error: null }));
    } catch (err) {
      const errName = err instanceof Error ? err.name : "";
      if (errName === "AbortError" || errName === "NotAllowedError") {
        setState((prev) => ({ ...prev, isPlaying: false }));
        return;
      }
      setState((prev) => ({
        ...prev,
        isPlaying: false,
        error: "Unable to play audio clip."
      }));
    }
  }, []);

  const pause = useCallback(() => {
    const audio = audioRef.current;
    if (audio && !audio.paused) {
      audio.pause();
    }
    setState((prev) => ({ ...prev, isPlaying: false }));
  }, []);

  const play = useCallback(async () => {
    const audio = ensureAudio();
    if (!audio || !audio.src) return;
    await safePlay(audio);
  }, [ensureAudio, safePlay]);

  const togglePlay = useCallback(async () => {
    const audio = ensureAudio();
    if (!audio || !audio.src) return;
    if (audio.paused) {
      await safePlay(audio);
    } else {
      audio.pause();
    }
  }, [ensureAudio, safePlay]);

  const seekTo = useCallback((seconds: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    const maxDuration =
      Number.isFinite(audio.duration) && audio.duration > 0
        ? audio.duration
        : activeStopRef.current?.durationSec ?? 0;
    const clamped = Math.min(Math.max(0, seconds), Math.max(0, maxDuration));
    audio.currentTime = clamped;
    setState((prev) => ({ ...prev, currentTime: clamped }));
    updateMediaSessionPosition(audio);
  }, []);

  const seekBy = useCallback(
    (deltaSeconds: number) => {
      const audio = audioRef.current;
      if (!audio) return;
      seekTo((audio.currentTime || 0) + deltaSeconds);
    },
    [seekTo]
  );

  const stopPlayback = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    setState((prev) => ({
      ...prev,
      isPlaying: false,
      currentTime: 0
    }));
  }, []);

  const loadStop = useCallback(
    async (stop: Stop, autoplay = false) => {
      const audio = ensureAudio();
      activeStopRef.current = stop;
      updateMediaSessionMetadata(stop, optionsRef.current.siteName);

      if (!audio) {
        setState({
          activeStop: stop,
          isPlaying: false,
          currentTime: 0,
          duration: stop.durationSec,
          isLoading: false,
          error: null
        });
        return;
      }

      const resolvedSrc = new URL(stop.audioUrl, window.location.origin).href;
      const isSameSource = audio.src === resolvedSrc;

      if (!isSameSource) {
        audio.pause();
        audio.src = stop.audioUrl;
        audio.currentTime = 0;
        setState({
          activeStop: stop,
          isPlaying: false,
          currentTime: 0,
          duration: stop.durationSec,
          isLoading: true,
          error: null
        });
        audio.load();
      } else {
        setState((prev) => ({
          ...prev,
          activeStop: stop,
          error: null
        }));
      }

      if (autoplay) {
        await safePlay(audio);
      }
    },
    [ensureAudio, safePlay]
  );

  useEffect(() => {
    const audio = ensureAudio();
    if (!audio) return;

    const onLoadedMetadata = () => {
      const dur =
        Number.isFinite(audio.duration) && audio.duration > 0
          ? audio.duration
          : activeStopRef.current?.durationSec ?? 0;
      setState((prev) => ({
        ...prev,
        duration: dur,
        isLoading: false
      }));
      updateMediaSessionPosition(audio);
    };

    const onDurationChange = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setState((prev) => ({ ...prev, duration: audio.duration }));
        updateMediaSessionPosition(audio);
      }
    };

    const onTimeUpdate = () => {
      setState((prev) => ({
        ...prev,
        currentTime: Number.isFinite(audio.currentTime) ? audio.currentTime : 0
      }));
      updateMediaSessionPosition(audio);
    };

    const onPlay = () => {
      setState((prev) => ({ ...prev, isPlaying: true, isLoading: false }));
      if (typeof navigator !== "undefined" && "mediaSession" in navigator) {
        try {
          navigator.mediaSession.playbackState = "playing";
        } catch {
          // Ignore
        }
      }
    };

    const onPause = () => {
      setState((prev) => ({ ...prev, isPlaying: false }));
      if (typeof navigator !== "undefined" && "mediaSession" in navigator) {
        try {
          navigator.mediaSession.playbackState = "paused";
        } catch {
          // Ignore
        }
      }
    };

    const onEnded = () => {
      setState((prev) => ({ ...prev, isPlaying: false }));
      optionsRef.current.onNextStop?.();
    };

    const onError = () => {
      setState((prev) => ({
        ...prev,
        isPlaying: false,
        isLoading: false
      }));
    };

    audio.addEventListener("loadedmetadata", onLoadedMetadata);
    audio.addEventListener("durationchange", onDurationChange);
    audio.addEventListener("timeupdate", onTimeUpdate);
    audio.addEventListener("play", onPlay);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("ended", onEnded);
    audio.addEventListener("error", onError);

    const mediaActions: MediaSessionAction[] = [
      "play",
      "pause",
      "seekbackward",
      "seekforward",
      "seekto",
      "previoustrack",
      "nexttrack"
    ];

    if (typeof navigator !== "undefined" && "mediaSession" in navigator) {
      const ms = navigator.mediaSession;
      const trySetHandler = (
        action: MediaSessionAction,
        handler: MediaSessionActionHandler | null
      ) => {
        try {
          ms.setActionHandler(action, handler);
        } catch {
          // Ignore unsupported MediaSession action
        }
      };

      trySetHandler("play", () => {
        void safePlay(audio);
      });
      trySetHandler("pause", () => {
        audio.pause();
      });
      trySetHandler("seekbackward", (details) => {
        seekBy(-(details.seekOffset ?? 15));
      });
      trySetHandler("seekforward", (details) => {
        seekBy(details.seekOffset ?? 15);
      });
      trySetHandler("seekto", (details) => {
        if (typeof details.seekTime === "number") {
          seekTo(details.seekTime);
        }
      });
      trySetHandler("previoustrack", () => {
        optionsRef.current.onPrevStop?.();
      });
      trySetHandler("nexttrack", () => {
        optionsRef.current.onNextStop?.();
      });
    }

    return () => {
      audio.removeEventListener("loadedmetadata", onLoadedMetadata);
      audio.removeEventListener("durationchange", onDurationChange);
      audio.removeEventListener("timeupdate", onTimeUpdate);
      audio.removeEventListener("play", onPlay);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("ended", onEnded);
      audio.removeEventListener("error", onError);
      audio.pause();
      if (typeof navigator !== "undefined" && "mediaSession" in navigator) {
        const ms = navigator.mediaSession;
        for (const action of mediaActions) {
          try {
            ms.setActionHandler(action, null);
          } catch {
            // Ignore unsupported MediaSession action
          }
        }
      }
    };
  }, [ensureAudio, safePlay, seekBy, seekTo]);

  return {
    state,
    loadStop,
    play,
    pause,
    togglePlay,
    seekTo,
    seekBy,
    stopPlayback
  };
}
