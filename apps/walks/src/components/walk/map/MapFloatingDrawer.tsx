import type { ReactNode } from "react";
import { CloseIcon } from "../../icons";

export interface MapFloatingDrawerProps {
  testId: string;
  ariaLabel: string;
  title: string;
  closeAriaLabel: string;
  maxWidthPx?: number;
  maxHeightPx?: number;
  onClose: () => void;
  children: ReactNode;
}

export function MapFloatingDrawer({
  testId,
  ariaLabel,
  title,
  closeAriaLabel,
  maxWidthPx = 270,
  maxHeightPx = 380,
  onClose,
  children
}: MapFloatingDrawerProps) {
  return (
    <div
      data-map-control="true"
      data-testid={testId}
      role="region"
      aria-label={ariaLabel}
      style={{
        position: "absolute",
        top: "50%",
        right: "62px",
        transform: "translateY(-50%)",
        left: "auto",
        width: `min(${maxWidthPx}px, calc(100% - 76px))`,
        maxHeight: `min(${maxHeightPx}px, calc(100% - 190px))`,
        overflowY: "auto",
        zIndex: 27,
        backgroundColor: "rgba(255, 253, 249, 0.97)",
        border: "1px solid var(--color-border-strong)",
        borderRadius: "var(--radius-md)",
        boxShadow: "var(--shadow-lg)",
        padding: "12px",
        display: "flex",
        flexDirection: "column",
        gap: "10px"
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
            fontSize: "0.84rem",
            fontWeight: 800,
            color: "var(--color-ink)"
          }}
        >
          {title}
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label={closeAriaLabel}
          style={{
            border: "none",
            background: "transparent",
            padding: "2px",
            color: "var(--color-ink-muted)",
            display: "inline-flex"
          }}
        >
          <CloseIcon size={16} />
        </button>
      </div>
      {children}
    </div>
  );
}
