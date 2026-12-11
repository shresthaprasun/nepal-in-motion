import { useEffect } from "react";
import {
  NEPAL_EMERGENCY_NUMBERS,
  type SiteConfig
} from "@nepal-in-motion/shared";
import { TRAVEL_GUIDES } from "../../content/guides";
import Link from "next/link";
import { BookOpenIcon, CloseIcon, FlameIcon, WarningIcon } from "../icons";

export interface EtiquetteModalProps {
  isOpen: boolean;
  config: SiteConfig;
  onClose: () => void;
}

export function EtiquetteModal({
  isOpen,
  config,
  onClose
}: EtiquetteModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className="modal-panel"
        data-testid="etiquette-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="etiquette-modal-title"
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
            marginBottom: "14px"
          }}
        >
          <h2 id="etiquette-modal-title" style={{ fontSize: "1.25rem" }}>
            {config.shortName} Etiquette &amp; Aarati
          </h2>
          <button
            type="button"
            className="icon-btn"
            data-testid="close-etiquette-modal"
            onClick={onClose}
            aria-label="Close etiquette and Aarati guide"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        {/* Sandhya Aarati Timing */}
        <section
          style={{
            padding: "12px 14px",
            borderRadius: "var(--radius-md)",
            backgroundColor: "var(--color-gold-soft)",
            border: "1px solid rgba(217, 138, 22, 0.35)",
            marginBottom: "14px"
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              fontWeight: 700,
              marginBottom: "6px",
              color: "#8f5705"
            }}
          >
            <FlameIcon size={18} />
            <span>Evening Sandhya Aarati Timings</span>
          </div>
          <p style={{ fontSize: "0.9rem" }}>{config.aaratiTimingSummary}</p>
        </section>

        {/* Restricted Zones Guidance */}
        {config.restrictedZones.length > 0 ? (
          <section style={{ marginBottom: "16px" }}>
            <h3
              style={{
                fontSize: "0.95rem",
                marginBottom: "8px",
                color: "var(--color-crimson-dark)",
                display: "flex",
                alignItems: "center",
                gap: "6px"
              }}
            >
              <WarningIcon size={18} />
              <span>Inner Sanctum &amp; Non-Hindu Access</span>
            </h3>
            <div style={{ display: "grid", gap: "8px" }}>
              {config.restrictedZones.map((zone) => (
                <div
                  key={zone.id}
                  style={{
                    padding: "10px 12px",
                    borderRadius: "var(--radius-sm)",
                    backgroundColor: "var(--color-crimson-soft)",
                    border: "1px solid rgba(158, 42, 43, 0.25)",
                    fontSize: "0.875rem"
                  }}
                >
                  <div style={{ fontWeight: 700, marginBottom: "4px" }}>
                    {zone.label} ({zone.badgeText})
                  </div>
                  <p>{zone.description}</p>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {/* Cultural Etiquette Rules */}
        <section style={{ marginBottom: "16px" }}>
          <h3 style={{ fontSize: "0.95rem", marginBottom: "8px" }}>
            Visitor Etiquette Guidelines
          </h3>
          <ol
            style={{
              margin: 0,
              paddingLeft: "20px",
              display: "grid",
              gap: "8px",
              fontSize: "0.9rem"
            }}
          >
            {config.etiquetteRules.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ol>
        </section>

        {/* Site-Specific Visitor Guides */}
        {TRAVEL_GUIDES.filter((g) => g.siteId === config.siteId).length > 0 ? (
          <section
            style={{ marginBottom: "16px" }}
            data-testid="site-visitor-guides"
          >
            <h3 style={{ fontSize: "0.95rem", marginBottom: "8px" }}>
              {config.shortName} Visitor Guides
            </h3>
            <div style={{ display: "grid", gap: "8px" }}>
              {TRAVEL_GUIDES.filter((g) => g.siteId === config.siteId).map(
                (guide) => (
                  <Link
                    key={guide.slug}
                    href={`/guides/${guide.slug}`}
                    onClick={onClose}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "10px",
                      padding: "10px 12px",
                      borderRadius: "var(--radius-sm)",
                      backgroundColor: "var(--color-bg-cream)",
                      border: "1px solid var(--color-border-strong)",
                      color: "var(--color-ink)",
                      textDecoration: "none",
                      fontSize: "0.875rem",
                      fontWeight: 600
                    }}
                  >
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "8px"
                      }}
                    >
                      <BookOpenIcon
                        size={16}
                        style={{ color: "var(--color-teal)", flexShrink: 0 }}
                      />
                      <span>{guide.shortTitle}</span>
                    </span>
                    <span
                      style={{
                        fontSize: "0.75rem",
                        color: "var(--color-ink-muted)",
                        whiteSpace: "nowrap"
                      }}
                    >
                      {guide.readingMinutes} min →
                    </span>
                  </Link>
                )
              )}
            </div>
          </section>
        ) : null}

        {/* Offline Nepal in Motion Emergency Info Card (shared platform safety) */}
        <section
          style={{
            marginBottom: "16px",
            padding: "12px",
            borderRadius: "var(--radius-sm)",
            backgroundColor: "var(--color-crimson-soft)",
            border: "1px solid rgba(158, 42, 43, 0.3)"
          }}
          data-testid="walk-offline-emergency-card"
        >
          <h3
            style={{
              fontSize: "0.9rem",
              marginBottom: "6px",
              color: "var(--color-crimson-dark)"
            }}
          >
            Nepal in Motion · Offline Emergency Contacts
          </h3>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
            {NEPAL_EMERGENCY_NUMBERS.map((em) => (
              <a
                key={em.id}
                href={`tel:${em.number}`}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "4px",
                  padding: "4px 9px",
                  borderRadius: "9999px",
                  backgroundColor: "#ffffff",
                  border: "1px solid rgba(158, 42, 43, 0.25)",
                  color: "var(--color-ink)",
                  fontSize: "0.76rem",
                  fontWeight: 700,
                  textDecoration: "none"
                }}
              >
                <span>{em.label.en}:</span>
                <strong style={{ color: "var(--color-crimson-dark)" }}>
                  {em.number}
                </strong>
              </a>
            ))}
          </div>
        </section>

        {/* Relevant Companion Apps & Services */}
        {config.relevantApps && config.relevantApps.length > 0 ? (
          <section style={{ marginBottom: "16px" }}>
            <h3 style={{ fontSize: "0.95rem", marginBottom: "8px" }}>
              Relevant Apps &amp; Local Services
            </h3>
            <div style={{ display: "grid", gap: "8px" }}>
              {config.relevantApps.map((app) => (
                <a
                  key={app.id}
                  href={app.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "10px",
                    padding: "10px 12px",
                    borderRadius: "var(--radius-sm)",
                    backgroundColor: "var(--color-bg-cream)",
                    border: "1px solid var(--color-border-strong)",
                    color: "var(--color-ink)",
                    textDecoration: "none",
                    fontSize: "0.875rem"
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700 }}>{app.name}</div>
                    {app.description ? (
                      <div style={{ fontSize: "0.78rem", color: "var(--color-ink-muted)" }}>
                        {app.description}
                      </div>
                    ) : null}
                  </div>
                  {app.category ? (
                    <span className="badge badge-teal">{app.category}</span>
                  ) : null}
                </a>
              ))}
            </div>
          </section>
        ) : null}

        <button
          type="button"
          className="btn btn-secondary"
          style={{ width: "100%" }}
          onClick={onClose}
        >
          Back to Walk Map
        </button>
      </div>
    </div>
  );
}
