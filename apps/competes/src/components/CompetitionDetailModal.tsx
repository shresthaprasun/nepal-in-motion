"use client";

import type { PlatformLocale } from "@nepal-in-motion/shared";
import { useEffect, useState } from "react";
import {
  CATEGORY_LABELS,
  type Competition,
  type OrganizerEntity
} from "../lib/types";

export interface CompetitionDetailModalProps {
  competition: Competition;
  organizer?: OrganizerEntity;
  locale: PlatformLocale;
  onClose: () => void;
  onSelectOrganizer?: (organizerId: string) => void;
}

export function CompetitionDetailModal({
  competition,
  organizer,
  locale,
  onClose,
  onSelectOrganizer
}: CompetitionDetailModalProps) {
  const [registered, setRegistered] = useState(false);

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
      data-testid="competition-detail-modal"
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
              {CATEGORY_LABELS[competition.category][locale]} ·{" "}
              {competition.district}, {competition.province}
            </span>
            <h2
              id="pillar-modal-title"
              style={{
                fontFamily: "var(--font-serif)",
                margin: "8px 0 4px",
                fontSize: "1.45rem"
              }}
            >
              {competition.title[locale]}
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
          {competition.summary[locale]}
        </p>

        <div style={{ marginBottom: "14px" }}>
          <strong
            style={{ display: "block", fontSize: "0.84rem", marginBottom: "4px" }}
          >
            Format, Schedule &amp; Rules
          </strong>
          <p style={{ margin: "0 0 6px", fontSize: "0.86rem", fontWeight: 700 }}>
            {competition.dateLabel} · {competition.format} · Prize Pool NPR{" "}
            {competition.prizePoolNpr.toLocaleString("en-US")}
          </p>
          <p style={{ margin: 0, fontSize: "0.9rem" }}>
            {competition.rulesSummary}
          </p>
        </div>

        <div style={{ marginBottom: "14px" }}>
          <strong
            style={{ display: "block", fontSize: "0.84rem", marginBottom: "6px" }}
          >
            Event Highlights
          </strong>
          <div className="pillar-badges">
            {competition.highlights.map((item) => (
              <span key={item} className="pillar-badge">
                {item}
              </span>
            ))}
            {competition.verifiedLeaderboard ? (
              <span className="pillar-badge pillar-badge--teal">
                Verified Leaderboard
              </span>
            ) : null}
          </div>
        </div>

        {organizer ? (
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
              Organized by · {organizer.type} (Est. {organizer.foundedYear})
            </div>
            <strong
              style={{ display: "block", fontSize: "0.98rem", margin: "2px 0" }}
            >
              {organizer.name[locale]}
            </strong>
            <p
              style={{
                margin: "0 0 8px",
                fontSize: "0.84rem",
                color: "var(--color-ink-muted)"
              }}
            >
              {organizer.story[locale]}
            </p>
            {onSelectOrganizer ? (
              <button
                type="button"
                className="pillar-btn"
                onClick={() => {
                  onClose();
                  onSelectOrganizer(organizer.id);
                }}
              >
                View Organizer Profile →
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
              Entry NPR {competition.entryFeeNpr.toLocaleString("en-US")}
            </div>
            <div style={{ fontSize: "0.76rem", color: "var(--color-ink-muted)" }}>
              {competition.status === "open"
                ? `${competition.slotsRemaining} slots remaining`
                : competition.status === "live-leaderboard"
                  ? "Live leaderboard active"
                  : "Registration opens soon"}
            </div>
          </div>
          <div style={{ display: "flex", gap: "8px" }}>
            {competition.status === "open" ? (
              <button
                type="button"
                className="pillar-btn pillar-btn--primary"
                onClick={() => setRegistered(true)}
              >
                {registered ? "✓ Slot Reserved" : "Reserve Entry"}
              </button>
            ) : null}
            <button type="button" className="pillar-btn" onClick={onClose}>
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
