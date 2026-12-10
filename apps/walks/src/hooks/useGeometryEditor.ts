import { useCallback, type Dispatch, type SetStateAction } from "react";
import type {
  MapIconStamp,
  MapShape,
  RestrictedZone
} from "@nepal-in-motion/shared";
import type { EditorTool } from "../components/walk/EditorPanel";
import type { RadialTarget } from "../components/walk/HeritageMap";
import { computeCoordsCentroid } from "../components/walk/map/mapMath";
import type { SiteBundle } from "../lib/siteLoader";

export interface UseGeometryEditorOptions {
  draftShapePoints: [number, number][];
  setDraftShapePoints: Dispatch<SetStateAction<[number, number][]>>;
  selectedShapeId: string | null;
  setSelectedShapeId: Dispatch<SetStateAction<string | null>>;
  selectedIconId: string | null;
  setSelectedIconId: Dispatch<SetStateAction<string | null>>;
  selectedZoneId: string | null;
  setSelectedZoneId: Dispatch<SetStateAction<string | null>>;
  setEditorTool: Dispatch<SetStateAction<EditorTool>>;
  setRadialTarget: Dispatch<SetStateAction<RadialTarget | null>>;
  mutateBundle: (
    updater: (prev: SiteBundle) => SiteBundle,
    options?: { coalesceKey?: string }
  ) => void;
}

export function useGeometryEditor({
  draftShapePoints,
  setDraftShapePoints,
  selectedShapeId,
  setSelectedShapeId,
  selectedIconId,
  setSelectedIconId,
  selectedZoneId,
  setSelectedZoneId,
  setEditorTool,
  setRadialTarget,
  mutateBundle
}: UseGeometryEditorOptions) {
  const createShapeFromDraft = useCallback(
    (
      geometry: "linestrip" | "polygon",
      polygonKind: "zone" | "border" = "zone"
    ) => {
      const minPts = geometry === "polygon" ? 3 : 2;
      if (draftShapePoints.length < minPts) return;
      const newId = `shape-${Date.now()}`;
      const isBorder = geometry === "polygon" && polygonKind === "border";
      const newShape: MapShape = {
        id: newId,
        geometry,
        polygonKind: geometry === "polygon" ? polygonKind : undefined,
        role: geometry === "polygon" ? (isBorder ? "border" : "zone") : "other",
        label:
          geometry === "polygon"
            ? isBorder
              ? "New Border"
              : "New Area"
            : "New Polyline",
        description: "",
        color:
          geometry === "polygon"
            ? isBorder
              ? "#9E2A2B"
              : "#7B2CBF"
            : "#1F6E78",
        strokeWidth: 3,
        dashed: false,
        points: draftShapePoints
      };
      mutateBundle((prev) => ({
        ...prev,
        config: {
          ...prev.config,
          shapes: [...(prev.config.shapes ?? []), newShape]
        }
      }));
      setDraftShapePoints([]);
      setSelectedShapeId(newId);
      setSelectedZoneId(null);
      setEditorTool("select");
      setRadialTarget({
        kind: "shape",
        id: newId,
        coords: computeCoordsCentroid(draftShapePoints, [0, 0])
      });
    },
    [
      draftShapePoints,
      mutateBundle,
      setDraftShapePoints,
      setEditorTool,
      setRadialTarget,
      setSelectedShapeId,
      setSelectedZoneId
    ]
  );

  const handleInsertShapeVertex = useCallback(
    (shapeId: string, afterIndex: number, coords: [number, number]) => {
      mutateBundle((prev) => ({
        ...prev,
        config: {
          ...prev.config,
          shapes: (prev.config.shapes ?? []).map((sh) =>
            sh.id === shapeId
              ? {
                  ...sh,
                  points: [
                    ...sh.points.slice(0, afterIndex + 1),
                    coords,
                    ...sh.points.slice(afterIndex + 1)
                  ]
                }
              : sh
          )
        }
      }));
    },
    [mutateBundle]
  );

  const handleToggleShapePolygonKind = useCallback(
    (shapeId: string) => {
      mutateBundle((prev) => ({
        ...prev,
        config: {
          ...prev.config,
          shapes: (prev.config.shapes ?? []).map((sh) =>
            sh.id === shapeId
              ? {
                  ...sh,
                  polygonKind: sh.polygonKind === "border" ? "zone" : "border",
                  role: sh.polygonKind === "border" ? "zone" : "border"
                }
              : sh
          )
        }
      }));
    },
    [mutateBundle]
  );

  const handleUpdateIconStamp = useCallback(
    (iconId: string, patch: Partial<MapIconStamp>) => {
      mutateBundle(
        (prev) => ({
          ...prev,
          config: {
            ...prev.config,
            mapIcons: (prev.config.mapIcons ?? []).map((ic) =>
              ic.id === iconId ? { ...ic, ...patch } : ic
            )
          }
        }),
        patch.coords ? { coalesceKey: `icon-move-${iconId}` } : undefined
      );
    },
    [mutateBundle]
  );

  const handleRotateIconStamp = useCallback(
    (iconId: string, deltaDeg: number) => {
      mutateBundle((prev) => ({
        ...prev,
        config: {
          ...prev.config,
          mapIcons: (prev.config.mapIcons ?? []).map((ic) =>
            ic.id === iconId
              ? { ...ic, rotationDeg: (ic.rotationDeg + deltaDeg + 360) % 360 }
              : ic
          )
        }
      }));
    },
    [mutateBundle]
  );

  const handleDeleteIconStamp = useCallback(
    (iconId: string) => {
      mutateBundle((prev) => ({
        ...prev,
        config: {
          ...prev.config,
          mapIcons: (prev.config.mapIcons ?? []).filter((ic) => ic.id !== iconId)
        }
      }));
      if (selectedIconId === iconId) setSelectedIconId(null);
    },
    [mutateBundle, selectedIconId, setSelectedIconId]
  );

  const handleUpdateShape = useCallback(
    (shapeId: string, patch: Partial<MapShape>) => {
      mutateBundle((prev) => ({
        ...prev,
        config: {
          ...prev.config,
          shapes: (prev.config.shapes ?? []).map((sh) =>
            sh.id === shapeId ? { ...sh, ...patch } : sh
          )
        }
      }));
    },
    [mutateBundle]
  );

  const handleMoveShapeVertex = useCallback(
    (shapeId: string, vertexIndex: number, coords: [number, number]) => {
      mutateBundle(
        (prev) => ({
          ...prev,
          config: {
            ...prev.config,
            shapes: (prev.config.shapes ?? []).map((sh) =>
              sh.id === shapeId
                ? {
                    ...sh,
                    points: sh.points.map((pt, idx) =>
                      idx === vertexIndex ? coords : pt
                    )
                  }
                : sh
            )
          }
        }),
        { coalesceKey: `shape-vertex-${shapeId}-${vertexIndex}` }
      );
    },
    [mutateBundle]
  );

  const handleDeleteShape = useCallback(
    (shapeId: string) => {
      mutateBundle((prev) => ({
        ...prev,
        config: {
          ...prev.config,
          shapes: (prev.config.shapes ?? []).filter((sh) => sh.id !== shapeId)
        }
      }));
      if (selectedShapeId === shapeId) {
        setSelectedShapeId(null);
      }
    },
    [mutateBundle, selectedShapeId, setSelectedShapeId]
  );

  const handleUpdateZone = useCallback(
    (zoneId: string, patch: Partial<RestrictedZone>) => {
      mutateBundle((prev) => ({
        ...prev,
        config: {
          ...prev.config,
          restrictedZones: prev.config.restrictedZones.map((z) =>
            z.id === zoneId ? { ...z, ...patch } : z
          )
        }
      }));
    },
    [mutateBundle]
  );

  const handleDeleteZone = useCallback(
    (zoneId: string) => {
      mutateBundle((prev) => ({
        ...prev,
        config: {
          ...prev.config,
          restrictedZones: prev.config.restrictedZones.filter(
            (z) => z.id !== zoneId
          )
        }
      }));
      if (selectedZoneId === zoneId) {
        setSelectedZoneId(null);
      }
    },
    [mutateBundle, selectedZoneId, setSelectedZoneId]
  );

  const handleDeleteElevationPoint = useCallback(
    (elevId: string) => {
      mutateBundle((prev) => ({
        ...prev,
        config: {
          ...prev.config,
          elevationPoints: (prev.config.elevationPoints ?? []).filter(
            (ep) => ep.id !== elevId
          )
        }
      }));
    },
    [mutateBundle]
  );

  return {
    createShapeFromDraft,
    handleInsertShapeVertex,
    handleToggleShapePolygonKind,
    handleUpdateIconStamp,
    handleRotateIconStamp,
    handleDeleteIconStamp,
    handleUpdateShape,
    handleMoveShapeVertex,
    handleDeleteShape,
    handleUpdateZone,
    handleDeleteZone,
    handleDeleteElevationPoint
  };
}
