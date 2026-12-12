import { AccountBadge } from "@nepal-in-motion/auth";
import { useEffect, useRef, useState } from "react";
import type { OfflineSiteMetadata } from "../../lib/offlineCache";
import Link from "next/link";
import type { SiteBundle } from "../../lib/siteLoader";
import { EditIcon, InfoIcon, MoreVerticalIcon } from "../icons";
import { OfflineButton } from "./OfflineButton";

export interface SiteHeaderProps {
  bundle: SiteBundle;
  isUnlocked: boolean;
  offlineMeta: OfflineSiteMetadata | null;
  editorMode: boolean;
  canEdit?: boolean;
  onOfflineSaved: (meta: OfflineSiteMetadata) => void;
  onToggleEditorMode: () => void;
  onOpenEtiquette: () => void;
}

export function SiteHeader({
  bundle,
  isUnlocked,
  offlineMeta,
  editorMode,
  canEdit = true,
  onOfflineSaved,
  onToggleEditorMode,
  onOpenEtiquette
}: SiteHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  return (
    <header
      className="walk-header"
      style={{ position: "relative", zIndex: 30 }}
    >
      <div className="walk-header-top">
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            minWidth: 0,
            flex: 1
          }}
        >
          <Link
            href="/"
            className="btn btn-ghost"
            style={{
              width: "36px",
              height: "36px",
              minHeight: "36px",
              padding: 0,
              borderRadius: "9999px",
              fontSize: "1.1rem",
              flexShrink: 0
            }}
            aria-label="Back to Heritage Walks Hub"
            title="Back"
          >
            ←
          </Link>
          <h1
            style={{
              fontSize: "1.02rem",
              fontWeight: 800,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
              flex: 1,
              minWidth: 0
            }}
          >
            {bundle.config.shortName}
          </h1>
        </div>

        <div
          ref={menuRef}
          style={{
            position: "relative",
            display: "flex",
            alignItems: "center",
            gap: "6px",
            flexShrink: 0
          }}
        >
          <AccountBadge compact />

          {canEdit ? (
            <button
              type="button"
              className="btn btn-secondary"
              data-testid={editorMode ? "editor-done-btn" : "editor-enter-btn"}
              aria-pressed={editorMode}
              onClick={onToggleEditorMode}
              style={{
                fontSize: "0.76rem",
                padding: "5px 10px",
                minHeight: "34px",
                whiteSpace: "nowrap",
                ...(editorMode
                  ? {
                      backgroundColor: "var(--color-gold)",
                      color: "#ffffff",
                      borderColor: "var(--color-gold)"
                    }
                  : {})
              }}
            >
              <EditIcon size={14} />
              <span>{editorMode ? "Done" : "Edit"}</span>
            </button>
          ) : null}

          <button
            type="button"
            className="btn btn-ghost"
            data-testid="site-menu-toggle"
            aria-label="Site menu"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
            style={{
              width: "36px",
              height: "36px",
              minHeight: "36px",
              padding: 0,
              borderRadius: "9999px",
              backgroundColor: menuOpen
                ? "rgba(28, 25, 23, 0.08)"
                : "transparent"
            }}
          >
            <MoreVerticalIcon size={20} />
          </button>

          {menuOpen ? (
            <div
              role="menu"
              data-testid="site-header-menu"
              aria-label="Site actions"
              style={{
                position: "absolute",
                top: "calc(100% + 8px)",
                right: 0,
                minWidth: "216px",
                backgroundColor: "rgba(255, 253, 249, 0.98)",
                border: "1px solid var(--color-border-strong)",
                borderRadius: "var(--radius-md)",
                boxShadow: "var(--shadow-lg)",
                padding: "6px",
                display: "flex",
                flexDirection: "column",
                gap: "2px",
                zIndex: 60
              }}
            >
              <OfflineButton
                bundle={bundle}
                isUnlocked={isUnlocked}
                metadata={offlineMeta}
                onSaved={onOfflineSaved}
                menuItem
              />
              <button
                type="button"
                role="menuitem"
                data-testid="editor-mode-toggle"
                aria-pressed={editorMode}
                onClick={() => {
                  setMenuOpen(false);
                  onToggleEditorMode();
                }}
                style={{
                  width: "100%",
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  padding: "9px 11px",
                  borderRadius: "var(--radius-sm)",
                  border: "none",
                  backgroundColor: editorMode
                    ? "rgba(217, 138, 22, 0.14)"
                    : "transparent",
                  color: editorMode ? "#8a5300" : "var(--color-ink)",
                  fontSize: "0.84rem",
                  fontWeight: 600,
                  textAlign: "left"
                }}
              >
                <EditIcon size={16} />
                <span>{editorMode ? "Done Editing Map" : "Edit Map"}</span>
              </button>
              <button
                type="button"
                role="menuitem"
                data-testid="etiquette-btn"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenEtiquette();
                }}
                style={{
                  width: "100%",
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  padding: "9px 11px",
                  borderRadius: "var(--radius-sm)",
                  border: "none",
                  backgroundColor: "transparent",
                  color: "var(--color-ink)",
                  fontSize: "0.84rem",
                  fontWeight: 600,
                  textAlign: "left"
                }}
              >
                <InfoIcon size={16} />
                <span>Info &amp; Visitor Guides</span>
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}
