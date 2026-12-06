import { useState } from "react";
import { trackEvent } from "../../lib/analytics";
import { getAffiliateRef } from "../../lib/entitlementClient";
import {
  formatBytes,
  saveSiteForOffline,
  type OfflineProgress,
  type OfflineSiteMetadata
} from "../../lib/offlineCache";
import type { SiteBundle } from "../../lib/siteLoader";
import { CheckCircleIcon, DownloadIcon } from "../icons";

export interface OfflineButtonProps {
  bundle: SiteBundle;
  isUnlocked: boolean;
  metadata: OfflineSiteMetadata | null;
  onSaved: (meta: OfflineSiteMetadata) => void;
  menuItem?: boolean;
}

export function OfflineButton({
  bundle,
  isUnlocked,
  metadata,
  onSaved,
  menuItem = false
}: OfflineButtonProps) {
  const [saving, setSaving] = useState(false);
  const [progress, setProgress] = useState<OfflineProgress | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    setError(null);
    try {
      const meta = await saveSiteForOffline(bundle, {
        isUnlocked,
        onProgress: (p) => setProgress(p)
      });
      onSaved(meta);
      trackEvent("offline_save", {
        siteId: bundle.config.siteId,
        ref: getAffiliateRef()
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save offline pack."
      );
    } finally {
      setSaving(false);
      setProgress(null);
    }
  };

  const fullLabel = saving
    ? progress
      ? `Saving ${progress.completed}/${progress.total}...`
      : "Saving offline..."
    : metadata?.offlineEnabled
      ? `Offline Ready · ${formatBytes(metadata.totalBytes)}`
      : "Save for Offline Walk";

  const compactLabel = saving
    ? "..."
    : metadata?.offlineEnabled
      ? formatBytes(metadata.totalBytes)
      : "Offline";

  return (
    <div
      style={{
        display: menuItem ? "flex" : "inline-flex",
        flexDirection: "column",
        gap: "2px",
        flexShrink: 0,
        width: menuItem ? "100%" : undefined
      }}
    >
      <button
        type="button"
        role={menuItem ? "menuitem" : undefined}
        className={
          menuItem
            ? undefined
            : `btn ${metadata?.offlineEnabled ? "btn-teal" : "btn-secondary"}`
        }
        data-testid="offline-btn"
        aria-label={fullLabel}
        title={fullLabel}
        onClick={handleSave}
        disabled={saving}
        style={
          menuItem
            ? {
                width: "100%",
                display: "flex",
                alignItems: "center",
                gap: "10px",
                padding: "9px 11px",
                borderRadius: "var(--radius-sm)",
                border: "none",
                backgroundColor: metadata?.offlineEnabled
                  ? "var(--color-teal-soft)"
                  : "transparent",
                color: metadata?.offlineEnabled
                  ? "var(--color-teal-dark)"
                  : "var(--color-ink)",
                fontSize: "0.84rem",
                fontWeight: 600,
                textAlign: "left"
              }
            : {
                fontSize: "0.75rem",
                padding: "5px 9px",
                minHeight: "34px",
                whiteSpace: "nowrap"
              }
        }
      >
        {metadata?.offlineEnabled ? (
          <CheckCircleIcon size={16} />
        ) : (
          <DownloadIcon size={16} />
        )}
        <span>{menuItem ? fullLabel : compactLabel}</span>
      </button>
      {error ? (
        <span
          role="alert"
          style={{ fontSize: "0.72rem", color: "var(--color-crimson)" }}
        >
          {error}
        </span>
      ) : null}
    </div>
  );
}
