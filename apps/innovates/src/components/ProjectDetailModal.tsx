"use client";

import type { PlatformLocale } from "@nepal-in-motion/shared";
import { useEffect, useState } from "react";
import {
  DOMAIN_LABELS,
  type InnovationProject,
  type ResearchLab
} from "../lib/types";

export interface ProjectDetailModalProps {
  project: InnovationProject;
  lab?: ResearchLab;
  locale: PlatformLocale;
  onClose: () => void;
  onSelectLab?: (labId: string) => void;
}

export function ProjectDetailModal({
  project,
  lab,
  locale,
  onClose,
  onSelectLab
}: ProjectDetailModalProps) {
  const [joined, setJoined] = useState(false);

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
      data-testid="project-detail-modal"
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
              {DOMAIN_LABELS[project.domain][locale]} · {project.district},{" "}
              {project.province}
            </span>
            <h2
              id="pillar-modal-title"
              style={{
                fontFamily: "var(--font-serif)",
                margin: "8px 0 4px",
                fontSize: "1.45rem"
              }}
            >
              {project.title[locale]}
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
          {project.summary[locale]}
        </p>

        <div style={{ marginBottom: "14px" }}>
          <strong
            style={{ display: "block", fontSize: "0.84rem", marginBottom: "4px" }}
          >
            Field Notes &amp; Deployment
          </strong>
          <p style={{ margin: "0 0 6px", fontSize: "0.86rem", fontWeight: 700 }}>
            {project.maturity} · License: {project.license} ·{" "}
            {project.activePilots} active pilots
          </p>
          <p style={{ margin: 0, fontSize: "0.9rem" }}>{project.fieldNotes}</p>
        </div>

        <div style={{ marginBottom: "14px" }}>
          <strong
            style={{ display: "block", fontSize: "0.84rem", marginBottom: "6px" }}
          >
            Open Tech Stack
          </strong>
          <div className="pillar-badges">
            {project.techStack.map((tech) => (
              <span key={tech} className="pillar-badge">
                {tech}
              </span>
            ))}
            {project.openForContributors ? (
              <span className="pillar-badge pillar-badge--amber">
                Seeking Contributors
              </span>
            ) : null}
          </div>
        </div>

        {lab ? (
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
              Maintained by · {lab.type} (Est. {lab.foundedYear})
            </div>
            <strong
              style={{ display: "block", fontSize: "0.98rem", margin: "2px 0" }}
            >
              {lab.name[locale]}
            </strong>
            <p
              style={{
                margin: "0 0 8px",
                fontSize: "0.84rem",
                color: "var(--color-ink-muted)"
              }}
            >
              {lab.mission[locale]}
            </p>
            {onSelectLab ? (
              <button
                type="button"
                className="pillar-btn"
                onClick={() => {
                  onClose();
                  onSelectLab(lab.id);
                }}
              >
                View Research Lab →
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
            <div className="pillar-meta-strong">{project.license} Open Source</div>
            <div style={{ fontSize: "0.76rem", color: "var(--color-ink-muted)" }}>
              {project.openForContributors
                ? "Open for engineers, researchers & field fellows"
                : "Maintained by core lab researchers"}
            </div>
          </div>
          <div style={{ display: "flex", gap: "8px" }}>
            {project.openForContributors ? (
              <button
                type="button"
                className="pillar-btn pillar-btn--primary"
                onClick={() => setJoined(true)}
              >
                {joined ? "✓ Fellowship Requested" : "Join as Contributor"}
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
