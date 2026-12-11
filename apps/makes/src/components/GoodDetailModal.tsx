"use client";

import type { PlatformLocale } from "@nepal-in-motion/shared";
import { useEffect } from "react";
import { CATEGORY_LABELS, type MadeGood, type NepaliEntity } from "../lib/types";

export interface GoodDetailModalProps {
  good: MadeGood;
  entity?: NepaliEntity;
  locale: PlatformLocale;
  onClose: () => void;
  onSelectEntity?: (entityId: string) => void;
}

export function GoodDetailModal({
  good,
  entity,
  locale,
  onClose,
  onSelectEntity
}: GoodDetailModalProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div
      className="pillar-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pillar-modal-title"
      data-testid="good-detail-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="pillar-modal">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: "12px",
            marginBottom: "12px"
          }}
        >
          <div>
            <span className="pillar-badge pillar-badge--amber">
              {CATEGORY_LABELS[good.category][locale]} · {good.district},{" "}
              {good.province}
            </span>
            <h2
              id="pillar-modal-title"
              style={{
                fontFamily: "var(--font-serif)",
                margin: "8px 0 4px",
                fontSize: "1.45rem"
              }}
            >
              {good.title[locale]}
            </h2>
          </div>
          <button
            type="button"
            className="pillar-btn"
            aria-label="Close detail dialog"
            onClick={onClose}
          >
            ✕
          </button>
        </div>

        <p style={{ margin: "0 0 14px", color: "var(--color-ink-muted)" }}>
          {good.summary[locale]}
        </p>

        <div style={{ marginBottom: "14px" }}>
          <strong style={{ display: "block", fontSize: "0.84rem", marginBottom: "4px" }}>
            Craft &amp; Provenance Story
          </strong>
          <p style={{ margin: 0, fontSize: "0.9rem" }}>{good.craftStory}</p>
        </div>

        <div style={{ marginBottom: "14px" }}>
          <strong style={{ display: "block", fontSize: "0.84rem", marginBottom: "6px" }}>
            Materials &amp; Origin Badges
          </strong>
          <div className="pillar-badges">
            {good.materials.map((mat) => (
              <span key={mat} className="pillar-badge">
                {mat}
              </span>
            ))}
            {good.originBadges.map((badge) => (
              <span key={badge} className="pillar-badge pillar-badge--amber">
                {badge}
              </span>
            ))}
          </div>
        </div>

        {entity ? (
          <div
            style={{
              padding: "12px 14px",
              borderRadius: "12px",
              border: "1px solid var(--color-border)",
              background: "var(--color-bg-elevated)",
              marginBottom: "16px"
            }}
          >
            <div style={{ fontSize: "0.76rem", color: "var(--color-ink-muted)" }}>
              Made by · {entity.type} (Est. {entity.foundedYear})
            </div>
            <strong style={{ display: "block", fontSize: "0.98rem", margin: "2px 0" }}>
              {entity.name[locale]}
            </strong>
            <p style={{ margin: "0 0 8px", fontSize: "0.84rem", color: "var(--color-ink-muted)" }}>
              {entity.story[locale]}
            </p>
            {onSelectEntity ? (
              <button
                type="button"
                className="pillar-btn"
                onClick={() => {
                  onClose();
                  onSelectEntity(entity.id);
                }}
              >
                View Maker Entity →
              </button>
            ) : null}
          </div>
        ) : null}

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "12px",
            borderTop: "1px solid var(--color-border)",
            paddingTop: "12px"
          }}
        >
          <div>
            <div className="pillar-price">
              NPR {good.priceNpr.toLocaleString("en-US")}
            </div>
            <div style={{ fontSize: "0.76rem", color: "var(--color-ink-muted)" }}>
              {good.exportReady
                ? "Available in Nepal & Export-Ready"
                : "Available in Nepal"}
            </div>
          </div>
          <button
            type="button"
            className="pillar-btn pillar-btn--primary"
            onClick={onClose}
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
