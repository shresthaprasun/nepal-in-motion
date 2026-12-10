import { useMemo } from "react";
import type { Amenity, AmenityCategory, WalkMode } from "@nepal-in-motion/shared";
import type { RadialTarget } from "../components/walk/HeritageMap";
import { computeCoordsCentroid } from "../components/walk/map/mapMath";
import { TRAVEL_GUIDES } from "../content/guides";
import type { SiteBundle } from "../lib/siteLoader";

export interface SiteSearchHit {
  id: string;
  kind: "stop" | "amenity" | "route" | "shape" | "icon" | "zone" | "guide";
  title: string;
  subtitle: string;
  onSelect: () => void;
}

export interface UseSiteSearchOptions {
  bundle: SiteBundle | null;
  query: string;
  editorMode: boolean;
  onFocusCoords: (coords: [number, number]) => void;
  onSelectStop: (stopId: string) => void;
  onSelectAmenity: (amenity: Amenity) => void;
  onEnableAmenityCategory: (category: AmenityCategory) => void;
  onChangeMode: (mode: WalkMode) => void;
  onSelectShapeId: (shapeId: string) => void;
  onSelectIconId: (iconId: string) => void;
  onActivateRadial: (target: RadialTarget) => void;
  onOpenEtiquette: () => void;
  onOpenGuide: (slug: string) => void;
}

export function useSiteSearch({
  bundle,
  query,
  editorMode,
  onFocusCoords,
  onSelectStop,
  onSelectAmenity,
  onEnableAmenityCategory,
  onChangeMode,
  onSelectShapeId,
  onSelectIconId,
  onActivateRadial,
  onOpenEtiquette,
  onOpenGuide
}: UseSiteSearchOptions): SiteSearchHit[] {
  return useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!bundle || !q) return [];
    const hits: SiteSearchHit[] = [];

    for (const stop of bundle.stops) {
      const hay =
        `${stop.title} ${stop.description ?? ""} ${stop.transcript} ${stop.etiquetteNote} ${stop.highlights.join(" ")}`.toLowerCase();
      if (hay.includes(q)) {
        hits.push({
          id: `stop-${stop.id}`,
          kind: "stop",
          title: `#${stop.order} ${stop.title}`,
          subtitle: "Spot / Audio Stop",
          onSelect: () => {
            onFocusCoords(stop.coords);
            if (editorMode) {
              onActivateRadial({ kind: "stop", id: stop.id, coords: stop.coords });
            } else {
              onSelectStop(stop.id);
            }
          }
        });
      }
    }

    for (const amenity of bundle.amenities) {
      const hay =
        `${amenity.name} ${amenity.category} ${amenity.description} ${amenity.tip ?? ""}`.toLowerCase();
      if (hay.includes(q)) {
        hits.push({
          id: `amenity-${amenity.id}`,
          kind: "amenity",
          title: amenity.name,
          subtitle: amenity.category.replace("_", " "),
          onSelect: () => {
            onEnableAmenityCategory(amenity.category);
            onFocusCoords(amenity.coords);
            onSelectAmenity(amenity);
          }
        });
      }
    }

    for (const m of ["sightseeing", "worship"] as const) {
      const r = bundle.routes[m];
      if (`${r.label} ${r.subtitle}`.toLowerCase().includes(q)) {
        hits.push({
          id: `route-${m}`,
          kind: "route",
          title: `${r.label} Route`,
          subtitle: `${r.stopIds.length} stops · ${r.estimatedMinutes} min`,
          onSelect: () => onChangeMode(m)
        });
      }
    }

    for (const sh of bundle.config.shapes ?? []) {
      if (
        `${sh.label} ${sh.description ?? ""} ${sh.role ?? ""}`
          .toLowerCase()
          .includes(q)
      ) {
        const center = computeCoordsCentroid(
          sh.points,
          bundle.config.defaultCenter
        );
        hits.push({
          id: `shape-${sh.id}`,
          kind: "shape",
          title: sh.label,
          subtitle:
            sh.geometry === "polygon" ? (sh.polygonKind ?? "zone") : "line",
          onSelect: () => {
            onFocusCoords(center);
            if (editorMode) {
              onSelectShapeId(sh.id);
              onActivateRadial({ kind: "shape", id: sh.id, coords: center });
            }
          }
        });
      }
    }

    for (const ic of bundle.config.mapIcons ?? []) {
      if (`${ic.label} ${ic.icon}`.toLowerCase().includes(q)) {
        hits.push({
          id: `icon-${ic.id}`,
          kind: "icon",
          title: ic.label,
          subtitle: `Icon (${ic.icon})`,
          onSelect: () => {
            onFocusCoords(ic.coords);
            if (editorMode) {
              onSelectIconId(ic.id);
              onActivateRadial({ kind: "icon", id: ic.id, coords: ic.coords });
            }
          }
        });
      }
    }

    for (const z of bundle.config.restrictedZones) {
      if (
        `${z.label} ${z.badgeText} ${z.description}`.toLowerCase().includes(q)
      ) {
        const c = computeCoordsCentroid(z.polygon, bundle.config.defaultCenter);
        hits.push({
          id: `zone-${z.id}`,
          kind: "zone",
          title: z.badgeText,
          subtitle: z.label,
          onSelect: () => {
            onFocusCoords(c);
            if (!editorMode) onOpenEtiquette();
          }
        });
      }
    }

    for (const g of TRAVEL_GUIDES.filter(
      (tg) => tg.siteId === bundle.config.siteId
    )) {
      if (`${g.title} ${g.summary}`.toLowerCase().includes(q)) {
        hits.push({
          id: `guide-${g.slug}`,
          kind: "guide",
          title: g.shortTitle,
          subtitle: `Visitor Guide · ${g.readingMinutes} min`,
          onSelect: () => onOpenGuide(g.slug)
        });
      }
    }

    return hits.slice(0, 8);
  }, [
    bundle,
    editorMode,
    onActivateRadial,
    onChangeMode,
    onEnableAmenityCategory,
    onFocusCoords,
    onOpenEtiquette,
    onOpenGuide,
    onSelectAmenity,
    onSelectIconId,
    onSelectShapeId,
    onSelectStop,
    query
  ]);
}
