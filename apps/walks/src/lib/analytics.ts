import type { FunnelEventName } from "@nepal-in-motion/shared";

export type { FunnelEventName };

export interface TrackEventOptions {
  siteId: string;
  stopId?: string;
  ref?: string | null;
}

export function trackEvent(
  event: FunnelEventName,
  options: TrackEventOptions
): void {
  if (typeof window === "undefined") return;
  const payload = {
    event,
    siteId: options.siteId,
    ...(options.stopId ? { stopId: options.stopId } : {}),
    ...(options.ref ? { ref: options.ref } : {})
  };

  try {
    void fetch("/api/event", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true
    }).catch(() => {
      // Swallow network errors cleanly when offline
    });
  } catch {
    // Ignore synchronous errors
  }
}
