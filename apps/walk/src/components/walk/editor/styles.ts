import type { CSSProperties } from "react";
import type { MapShapeRole } from "@nepal-invites/shared";

export type EditorTool =
  | "select"
  | "add_spot"
  | "edit_route"
  | "draw_shape"
  | "add_icon"
  | "add_elevation"
  | "add_restricted";

export const SHAPE_ROLES: Array<{ id: MapShapeRole; label: string }> = [
  { id: "zone", label: "Zone" },
  { id: "border", label: "Border" },
  { id: "route", label: "Route" },
  { id: "river", label: "River" },
  { id: "temple", label: "Temple (2.5D)" },
  { id: "restricted_zone", label: "Restricted Zone" },
  { id: "elevation", label: "Elevation" },
  { id: "other", label: "Other" }
];

export const SHAPE_COLORS = [
  { hex: "#7B2CBF", name: "Purple" },
  { hex: "#9E2A2B", name: "Crimson" },
  { hex: "#1F6E78", name: "Teal" },
  { hex: "#D98A16", name: "Gold" },
  { hex: "#2E7D32", name: "Forest" },
  { hex: "#4A2E2B", name: "Charcoal" }
];

export const fieldLabelStyle: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: "4px",
  fontSize: "0.75rem",
  fontWeight: 700,
  color: "var(--color-ink-muted)"
};

export const inputStyle: CSSProperties = {
  width: "100%",
  padding: "8px 10px",
  borderRadius: "var(--radius-sm)",
  border: "1px solid var(--color-border-strong)",
  backgroundColor: "var(--color-bg-card)",
  color: "var(--color-ink)",
  fontSize: "0.875rem",
  fontFamily: "var(--font-sans)"
};
