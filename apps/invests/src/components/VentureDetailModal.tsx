"use client";

import type { PlatformLocale } from "@nepal-in-motion/shared";
import { useEffect, useState } from "react";
import {
  SECTOR_LABELS,
  type SyndicateEntity,
  type VentureDeal
} from "../lib/types";

export interface VentureDetailModalProps {
  venture: VentureDeal;
  syndicate?: SyndicateEntity;
  locale: PlatformLocale;
  onClose: () => void;
  onSelectSyndicate?: (syndicateId: string) => void;
}

export function VentureDetailModal({
  venture,
  syndicate,
  locale,
  onClose,
  onSelectSyndicate
}: VentureDetailModalProps) {
  const [interested, setInterested] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const pct = Math.min(
    100,
    Math.round((venture.committedUsd / Math.max(1, venture.targetUsd)) * 100)
  );

  return (
    <div
      className="pillar-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pillar-modal-title"
      data-testid="venture-detail-modal"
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
              {SECTOR_LABELS[venture.sector][locale]} · {venture.district},{" "}
              {venture.province}
            </span>
            <h2
              id="pillar-modal-title"
              style={{
                fontFamily: "var(--font-serif)",
                margin: "8px 0 4px",
                fontSize: "1.45rem"
              }}
            >
              {venture.title[locale]}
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
          {venture.summary[locale]}
        </p>

        <div className="pillar-progress-wrap" style={{ marginBottom: "14px" }}>
          <div className="pillar-progress-label">
            <span>
              Committed ${venture.committedUsd.toLocaleString("en-US")} of $
              {venture.targetUsd.toLocaleString("en-US")}
            </span>
            <span>{pct}% funded</span>
          </div>
          <div className="pillar-progress-track">
            <div className="pillar-progress-fill" style={{ width: `${pct}%` }} />
          </div>
        </div>

        <div style={{ marginBottom: "14px" }}>
          <strong
            style={{ display: "block", fontSize: "0.84rem", marginBottom: "4px" }}
          >
            Use of Funds &amp; Round Terms
          </strong>
          <p style={{ margin: "0 0 6px", fontSize: "0.86rem", fontWeight: 700 }}>
            Stage: {venture.stage} · Min Ticket $
            {venture.minTicketUsd.toLocaleString("en-US")}
          </p>
          <p style={{ margin: 0, fontSize: "0.9rem" }}>{venture.useOfFunds}</p>
        </div>

        <div style={{ marginBottom: "14px" }}>
          <strong
            style={{ display: "block", fontSize: "0.84rem", marginBottom: "6px" }}
          >
            Impact Metrics &amp; Diligence
          </strong>
          <div className="pillar-badges">
            {venture.impactMetrics.map((metric) => (
              <span key={metric} className="pillar-badge">
                {metric}
              </span>
            ))}
            {venture.diasporaEligible ? (
              <span className="pillar-badge pillar-badge--teal">
                Diaspora Eligible
              </span>
            ) : null}
            {venture.vettedKyc ? (
              <span className="pillar-badge pillar-badge--amber">KYC Vetted</span>
            ) : null}
          </div>
        </div>

        {syndicate ? (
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
              Lead Syndicate · {syndicate.type} (Est. {syndicate.foundedYear})
            </div>
            <strong
              style={{ display: "block", fontSize: "0.98rem", margin: "2px 0" }}
            >
              {syndicate.name[locale]}
            </strong>
            <p
              style={{
                margin: "0 0 8px",
                fontSize: "0.84rem",
                color: "var(--color-ink-muted)"
              }}
            >
              {syndicate.thesis[locale]}
            </p>
            {onSelectSyndicate ? (
              <button
                type="button"
                className="pillar-btn"
                onClick={() => {
                  onClose();
                  onSelectSyndicate(syndicate.id);
                }}
              >
                View Lead Syndicate →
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
              Min Ticket ${venture.minTicketUsd.toLocaleString("en-US")}
            </div>
            <div style={{ fontSize: "0.76rem", color: "var(--color-ink-muted)" }}>
              {venture.diasporaEligible
                ? "Open to Nepali diaspora & local angels"
                : "Local Nepali institutional & angel round"}
            </div>
          </div>
          <div style={{ display: "flex", gap: "8px" }}>
            <button
              type="button"
              className="pillar-btn pillar-btn--primary"
              onClick={() => setInterested(true)}
            >
              {interested ? "✓ Data Room Requested" : "Request Deal Room"}
            </button>
            <button type="button" className="pillar-btn" onClick={onClose}>
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
