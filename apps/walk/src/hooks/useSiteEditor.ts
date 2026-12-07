import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type MutableRefObject,
  type SetStateAction
} from "react";
import {
  resolveRouteNodes,
  type MapIconStamp,
  type MapShape,
  type RestrictedZone,
  type RouteDefinition,
  type RouteNode,
  type Stop,
  type StopIconType,
  type WalkMode
} from "@nepal-invites/shared";
import type { EditorTool } from "../components/walk/EditorPanel";
import type { RadialTarget } from "../components/walk/HeritageMap";
import { computeCoordsCentroid } from "../components/walk/map/mapMath";
import { STAMP_ICON_OPTIONS } from "../components/walk/mapIconRegistry";
import type { StoredEditorCapability } from "../lib/editorAuth";
import {
  clearEditorDraft,
  exportBundleJson,
  saveEditorDraft
} from "../lib/editorStorage";
import type { SiteBundle } from "../lib/siteLoader";

export type EditorFormMode =
  | "stop"
  | "route"
  | "shape"
  | "icon"
  | "restricted_zone"
  | null;

function syncRouteWithNodes(
  route: RouteDefinition,
  nodes: RouteNode[],
  stops: Stop[]
): RouteDefinition {
  const resolved = resolveRouteNodes({ ...route, nodes }, stops);
  return {
    ...route,
    nodes: resolved,
    pathCoords: resolved.map((n) => n.coords)
  };
}

export interface UseSiteEditorOptions {
  bundle: SiteBundle | null;
  setBundle: Dispatch<SetStateAction<SiteBundle | null>>;
  baseBundleRef: MutableRefObject<SiteBundle | null>;
  mode: WalkMode;
  displayStopId: string | null;
  setDisplayStopId: Dispatch<SetStateAction<string | null>>;
  onEnterEditorMode: () => void;
}

export function useSiteEditor({
  bundle,
  setBundle,
  baseBundleRef,
  mode,
  displayStopId,
  setDisplayStopId,
  onEnterEditorMode
}: UseSiteEditorOptions) {
  const [editorCapability, setEditorCapability] =
    useState<StoredEditorCapability | null>(null);
  const [studioModalOpen, setStudioModalOpen] = useState(false);
  const [editorMode, setEditorMode] = useState(false);
  const [editorTool, setEditorTool] = useState<EditorTool>("select");
  const [activeStampIcon, setActiveStampIcon] = useState<StopIconType>("tree");
  const [editorFormMode, setEditorFormMode] = useState<EditorFormMode>(null);
  const [radialTarget, setRadialTarget] = useState<RadialTarget | null>(null);
  const [selectedRouteNodeIndex, setSelectedRouteNodeIndex] = useState<
    number | null
  >(null);
  const [selectedShapeId, setSelectedShapeId] = useState<string | null>(null);
  const [selectedIconId, setSelectedIconId] = useState<string | null>(null);
  const [draftShapePoints, setDraftShapePoints] = useState<[number, number][]>(
    []
  );
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(null);
  const [draftZonePoints, setDraftZonePoints] = useState<[number, number][]>(
    []
  );
  const [relocatingStopId, setRelocatingStopId] = useState<string | null>(null);
  const [hasEditorDraft, setHasEditorDraft] = useState(false);
  const [draftPersistSeq, setDraftPersistSeq] = useState(0);
  const [undoStack, setUndoStack] = useState<SiteBundle[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  const bundleRef = useRef<SiteBundle | null>(bundle);
  useEffect(() => {
    bundleRef.current = bundle;
  }, [bundle]);

  useEffect(() => {
    if (!saveNotice) return;
    const timer = window.setTimeout(() => setSaveNotice(null), 3200);
    return () => window.clearTimeout(timer);
  }, [saveNotice]);

  // Persist editor drafts outside React state updaters
  useEffect(() => {
    if (draftPersistSeq === 0 || !bundle) return;
    saveEditorDraft(bundle);
    setHasEditorDraft(true);
  }, [bundle, draftPersistSeq]);

  const mutateBundle = useCallback(
    (updater: (prev: SiteBundle) => SiteBundle) => {
      const snapshot = bundleRef.current;
      if (snapshot) {
        setUndoStack((stack) => [...stack.slice(-49), snapshot]);
      }
      setBundle((prev) => (prev ? updater(prev) : prev));
      setDraftPersistSeq((seq) => seq + 1);
    },
    [setBundle]
  );

  const handleUndo = useCallback(() => {
    if (draftShapePoints.length > 0) {
      setDraftShapePoints((prev) => prev.slice(0, -1));
      return;
    }
    if (draftZonePoints.length > 0) {
      setDraftZonePoints((prev) => prev.slice(0, -1));
      return;
    }
    if (undoStack.length === 0) return;

    const previous = undoStack[undoStack.length - 1];
    const nextStack = undoStack.slice(0, -1);
    setUndoStack(nextStack);
    setBundle(previous);
    setRadialTarget(null);
    setEditorFormMode(null);
    setRelocatingStopId(null);

    if (nextStack.length === 0 && previous === baseBundleRef.current) {
      clearEditorDraft(previous.config.siteId);
      setHasEditorDraft(false);
    } else {
      saveEditorDraft(previous);
      setHasEditorDraft(true);
    }
  }, [
    baseBundleRef,
    draftShapePoints.length,
    draftZonePoints.length,
    setBundle,
    undoStack
  ]);

  const handleSaveToServer = useCallback(async () => {
    const current = bundleRef.current;
    if (!current || isSaving) return;
    setIsSaving(true);
    try {
      const response = await fetch("/api/site-save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          siteId: current.config.siteId,
          config: current.config,
          stops: current.stops,
          routes: current.routes,
          amenities: current.amenities
        })
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      baseBundleRef.current = current;
      clearEditorDraft(current.config.siteId);
      setUndoStack([]);
      setHasEditorDraft(false);
      setSaveNotice("Saved to server");
    } catch {
      setSaveNotice("Failed to save to server");
    } finally {
      setIsSaving(false);
    }
  }, [baseBundleRef, isSaving]);

  const handleToggleEditorMode = useCallback(() => {
    setEditorMode((prev) => {
      const next = !prev;
      if (next) {
        onEnterEditorMode();
        setEditorTool("select");
        setEditorFormMode(null);
        setRadialTarget(null);
      } else {
        setEditorFormMode(null);
        setRadialTarget(null);
        setRelocatingStopId(null);
        setDraftZonePoints([]);
        setDraftShapePoints([]);
        setSelectedZoneId(null);
        setSelectedShapeId(null);
        setSelectedIconId(null);
      }
      return next;
    });
  }, [onEnterEditorMode]);

  const handleSelectEditorTool = useCallback(
    (nextTool: EditorTool) => {
      setEditorMode((prev) => {
        if (!prev) {
          onEnterEditorMode();
        }
        return true;
      });
      setEditorTool(nextTool);
      setRelocatingStopId(null);
      setRadialTarget(null);
      setEditorFormMode(null);
      setDraftZonePoints([]);
      setSelectedZoneId(null);
      if (nextTool !== "draw_polyline" && nextTool !== "draw_polygon") {
        setDraftShapePoints([]);
        if (nextTool !== "select") {
          setSelectedShapeId(null);
        }
      }
    },
    [onEnterEditorMode]
  );

  const handleOpenDetailsForm = useCallback(
    (target: RadialTarget) => {
      setRadialTarget(null);
      if (target.kind === "stop") {
        setDisplayStopId(target.id);
        setEditorFormMode("stop");
      } else if (target.kind === "icon") {
        setSelectedIconId(target.id);
        setEditorFormMode("icon");
      } else if (target.kind === "route_node") {
        setSelectedRouteNodeIndex(target.index);
        setEditorFormMode("route");
      } else if (target.kind === "route_edge") {
        setEditorFormMode("route");
      } else if (target.kind === "shape") {
        setSelectedShapeId(target.id);
        setEditorFormMode("shape");
      } else if (target.kind === "shape_edge") {
        setSelectedShapeId(target.shapeId);
        setEditorFormMode("shape");
      } else if (target.kind === "restricted_zone") {
        setSelectedZoneId(target.id);
        setEditorFormMode("restricted_zone");
      }
    },
    [setDisplayStopId]
  );

  const handleUpdateStop = useCallback(
    (stopId: string, patch: Partial<Stop>) => {
      mutateBundle((prev) => {
        const nextStops = prev.stops.map((s) =>
          s.id === stopId ? { ...s, ...patch } : s
        );
        if (!patch.coords) {
          return { ...prev, stops: nextStops };
        }
        const sightNodes = resolveRouteNodes(prev.routes.sightseeing, prev.stops);
        const worshipNodes = resolveRouteNodes(prev.routes.worship, prev.stops);
        return {
          ...prev,
          stops: nextStops,
          routes: {
            sightseeing: syncRouteWithNodes(
              prev.routes.sightseeing,
              sightNodes,
              nextStops
            ),
            worship: syncRouteWithNodes(
              prev.routes.worship,
              worshipNodes,
              nextStops
            )
          }
        };
      });
    },
    [mutateBundle]
  );

  const handleToggleStopMode = useCallback(
    (stopId: string, targetMode: WalkMode) => {
      mutateBundle((prev) => {
        const stop = prev.stops.find((s) => s.id === stopId);
        if (!stop) return prev;
        const hasMode = stop.modes.includes(targetMode);
        const nextModes: WalkMode[] = hasMode
          ? stop.modes.filter((m) => m !== targetMode)
          : [...stop.modes, targetMode];
        const nextRoute = prev.routes[targetMode];
        const nextStopIds = hasMode
          ? nextRoute.stopIds.filter((id) => id !== stopId)
          : nextRoute.stopIds.includes(stopId)
            ? nextRoute.stopIds
            : [...nextRoute.stopIds, stopId];
        return {
          ...prev,
          stops: prev.stops.map((s) =>
            s.id === stopId ? { ...s, modes: nextModes } : s
          ),
          routes: {
            ...prev.routes,
            [targetMode]: { ...nextRoute, stopIds: nextStopIds }
          }
        };
      });
    },
    [mutateBundle]
  );

  const handleDeleteStop = useCallback(
    (stopId: string) => {
      mutateBundle((prev) => {
        const nextStops = prev.stops.filter((s) => s.id !== stopId);
        const filterRoute = (r: RouteDefinition): RouteDefinition => {
          const nodes = resolveRouteNodes(r, prev.stops).filter(
            (n) => !(n.type === "spot" && n.stopId === stopId)
          );
          return {
            ...syncRouteWithNodes(r, nodes, nextStops),
            stopIds: r.stopIds.filter((id) => id !== stopId)
          };
        };
        return {
          ...prev,
          stops: nextStops,
          routes: {
            sightseeing: filterRoute(prev.routes.sightseeing),
            worship: filterRoute(prev.routes.worship)
          }
        };
      });
      if (displayStopId === stopId) {
        setDisplayStopId(null);
      }
      setEditorFormMode(null);
      setRelocatingStopId(null);
    },
    [displayStopId, mutateBundle, setDisplayStopId]
  );

  const mutateActiveRouteNodes = useCallback(
    (updater: (nodes: RouteNode[], stops: Stop[]) => RouteNode[]) => {
      mutateBundle((prev) => {
        const current = resolveRouteNodes(prev.routes[mode], prev.stops);
        const nextNodes = updater(current, prev.stops);
        return {
          ...prev,
          routes: {
            ...prev.routes,
            [mode]: syncRouteWithNodes(prev.routes[mode], nextNodes, prev.stops)
          }
        };
      });
    },
    [mode, mutateBundle]
  );

  const handleUpdateRoute = useCallback(
    (patch: Partial<RouteDefinition>) => {
      mutateBundle((prev) => ({
        ...prev,
        routes: {
          ...prev.routes,
          [mode]: { ...prev.routes[mode], ...patch }
        }
      }));
    },
    [mode, mutateBundle]
  );

  const handleRouteClick = useCallback(() => {
    setEditorTool("add_anchor");
    setSelectedZoneId(null);
    setSelectedShapeId(null);
    setRadialTarget(null);
  }, []);

  const createShapeFromDraft = useCallback(
    (geometry: "linestrip" | "polygon", polygonKind: "zone" | "border" = "zone") => {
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
    [draftShapePoints, mutateBundle]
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
      mutateBundle((prev) => ({
        ...prev,
        config: {
          ...prev.config,
          mapIcons: (prev.config.mapIcons ?? []).map((ic) =>
            ic.id === iconId ? { ...ic, ...patch } : ic
          )
        }
      }));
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
    [mutateBundle, selectedIconId]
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
      mutateBundle((prev) => ({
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
      }));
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
    [mutateBundle, selectedShapeId]
  );

  const handleMoveRouteNode = useCallback(
    (index: number, coords: [number, number]) => {
      mutateActiveRouteNodes((nodes) =>
        nodes.map((n, i) => (i === index ? { ...n, coords } : n))
      );
    },
    [mutateActiveRouteNodes]
  );

  const handleInsertRouteNode = useCallback(
    (afterIndex: number, coords: [number, number]) => {
      const newNode: RouteNode = {
        id: `node-wp-${Date.now()}`,
        type: "waypoint",
        coords
      };
      mutateActiveRouteNodes((nodes) => [
        ...nodes.slice(0, afterIndex + 1),
        newNode,
        ...nodes.slice(afterIndex + 1)
      ]);
      setSelectedRouteNodeIndex(afterIndex + 1);
    },
    [mutateActiveRouteNodes]
  );

  const handleUpdateRouteNode = useCallback(
    (index: number, patch: Partial<RouteNode>) => {
      mutateActiveRouteNodes((nodes) =>
        nodes.map((n, i) => (i === index ? { ...n, ...patch } : n))
      );
    },
    [mutateActiveRouteNodes]
  );

  const handleMoveRouteNodeOrder = useCallback(
    (index: number, direction: -1 | 1) => {
      const target = index + direction;
      mutateActiveRouteNodes((nodes) => {
        if (target < 0 || target >= nodes.length) return nodes;
        const copy = [...nodes];
        const [item] = copy.splice(index, 1);
        copy.splice(target, 0, item);
        return copy;
      });
      setSelectedRouteNodeIndex((prev) =>
        prev === index ? Math.max(0, target) : prev
      );
    },
    [mutateActiveRouteNodes]
  );

  const handleDeleteRouteNode = useCallback(
    (index: number) => {
      mutateActiveRouteNodes((nodes) => nodes.filter((_, i) => i !== index));
      setSelectedRouteNodeIndex(null);
    },
    [mutateActiveRouteNodes]
  );

  const handleUndoRoutePoint = useCallback(() => {
    mutateActiveRouteNodes((nodes) => nodes.slice(0, -1));
    setSelectedRouteNodeIndex(null);
  }, [mutateActiveRouteNodes]);

  const handleReverseRoute = useCallback(() => {
    mutateActiveRouteNodes((nodes) => [...nodes].reverse());
    setSelectedRouteNodeIndex(null);
  }, [mutateActiveRouteNodes]);

  const handleSyncRouteFromStops = useCallback(() => {
    mutateBundle((prev) => {
      const byId = new Map(prev.stops.map((s) => [s.id, s]));
      const nodes: RouteNode[] = prev.routes[mode].stopIds
        .map((id) => byId.get(id))
        .filter((s): s is Stop => Boolean(s))
        .map((s) => ({
          id: `node-spot-${s.id}`,
          type: "spot" as const,
          stopId: s.id,
          coords: [s.coords[0], s.coords[1]]
        }));
      return {
        ...prev,
        routes: {
          ...prev.routes,
          [mode]: syncRouteWithNodes(prev.routes[mode], nodes, prev.stops)
        }
      };
    });
    setSelectedRouteNodeIndex(null);
  }, [mode, mutateBundle]);

  const handleClearRoute = useCallback(() => {
    mutateActiveRouteNodes(() => []);
    setSelectedRouteNodeIndex(null);
  }, [mutateActiveRouteNodes]);

  const createZoneFromPolygon = useCallback(
    (polygon: [number, number][]) => {
      const newId = `zone-${Date.now()}`;
      const newZone: RestrictedZone = {
        id: newId,
        label: "New Restricted Spot",
        badgeText: "Restricted Area",
        description: "Please observe local access and photography restrictions.",
        polygon
      };
      mutateBundle((prev) => ({
        ...prev,
        config: {
          ...prev.config,
          restrictedZones: [...prev.config.restrictedZones, newZone]
        }
      }));
      setDraftZonePoints([]);
      setSelectedZoneId(newId);
      setRadialTarget({
        kind: "restricted_zone",
        id: newId,
        coords: polygon[0] ?? [0, 0]
      });
    },
    [mutateBundle]
  );

  const handleQuickBoxZone = useCallback(() => {
    const center = draftZonePoints[draftZonePoints.length - 1];
    if (!center) return;
    const dLat = 0.00028;
    const dLng = 0.00032;
    createZoneFromPolygon([
      [Number((center[0] + dLat).toFixed(5)), Number((center[1] - dLng).toFixed(5))],
      [Number((center[0] + dLat).toFixed(5)), Number((center[1] + dLng).toFixed(5))],
      [Number((center[0] - dLat).toFixed(5)), Number((center[1] + dLng).toFixed(5))],
      [Number((center[0] - dLat).toFixed(5)), Number((center[1] - dLng).toFixed(5))]
    ]);
  }, [createZoneFromPolygon, draftZonePoints]);

  const handleFinishZone = useCallback(() => {
    if (draftZonePoints.length < 3) return;
    createZoneFromPolygon(draftZonePoints);
  }, [createZoneFromPolygon, draftZonePoints]);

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
    [mutateBundle, selectedZoneId]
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

  const handleEditorMapClick = useCallback(
    (coords: [number, number]) => {
      if (!editorMode || !bundle) return;

      if (relocatingStopId) {
        handleUpdateStop(relocatingStopId, { coords });
        setRelocatingStopId(null);
        return;
      }

      if (editorTool === "select") {
        setRadialTarget(null);
        return;
      }

      if (editorTool === "add_spot") {
        const nextOrder =
          bundle.stops.reduce((max, s) => Math.max(max, s.order), 0) + 1;
        const newId = `stop-custom-${Date.now()}`;
        const newStop: Stop = {
          id: newId,
          order: nextOrder,
          title: `Important Spot #${nextOrder}`,
          description:
            "Describe the cultural story or significance of this spot.",
          icon: "star",
          modes: [mode],
          isFree: true,
          coords,
          durationSec: 20,
          audioUrl:
            bundle.stops[0]?.audioUrl ??
            "/sites/pashupati/audio/01-west-gate.wav",
          etiquetteNote: "Please observe respectful heritage etiquette here.",
          restrictedForNonHindus: false,
          transcript:
            "Describe the cultural story or significance of this spot.",
          highlights: []
        };
        mutateBundle((prev) => {
          const nextStops = [...prev.stops, newStop];
          const existingNodes = resolveRouteNodes(prev.routes[mode], prev.stops);
          const nextNodes: RouteNode[] = [
            ...existingNodes,
            {
              id: `node-spot-${newId}`,
              type: "spot",
              stopId: newId,
              coords
            }
          ];
          return {
            ...prev,
            stops: nextStops,
            routes: {
              ...prev.routes,
              [mode]: {
                ...syncRouteWithNodes(prev.routes[mode], nextNodes, nextStops),
                stopIds: [...prev.routes[mode].stopIds, newId]
              }
            }
          };
        });
        setDisplayStopId(newId);
        setSelectedZoneId(null);
        setEditorTool("select");
        setRadialTarget({ kind: "stop", id: newId, coords });
        return;
      }

      if (editorTool === "add_icon") {
        const opt = STAMP_ICON_OPTIONS.find((o) => o.id === activeStampIcon);
        const newIcon: MapIconStamp = {
          id: `icon-${Date.now()}`,
          icon: activeStampIcon,
          label: opt?.label ?? "Landmark",
          coords,
          rotationDeg: 0,
          scale: 1,
          color: opt?.defaultColor ?? "#2E7D32"
        };
        mutateBundle((prev) => ({
          ...prev,
          config: {
            ...prev.config,
            mapIcons: [...(prev.config.mapIcons ?? []), newIcon]
          }
        }));
        setSelectedIconId(newIcon.id);
        setRadialTarget({ kind: "icon", id: newIcon.id, coords });
        return;
      }

      if (editorTool === "add_anchor") {
        const newNode: RouteNode = {
          id: `node-wp-${Date.now()}`,
          type: "waypoint",
          coords
        };
        mutateActiveRouteNodes((nodes) => [...nodes, newNode]);
        return;
      }

      if (editorTool === "draw_polyline" || editorTool === "draw_polygon") {
        setDraftShapePoints((prev) => [...prev, coords]);
        setSelectedShapeId(null);
        setSelectedZoneId(null);
        return;
      }
    },
    [
      activeStampIcon,
      bundle,
      editorMode,
      editorTool,
      handleUpdateStop,
      mode,
      mutateActiveRouteNodes,
      mutateBundle,
      relocatingStopId,
      setDisplayStopId
    ]
  );

  const handleExportEditorJson = useCallback(() => {
    if (!bundle) return;
    const json = exportBundleJson(bundle);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${bundle.config.siteId}-walk-edits.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [bundle]);

  const handleResetEditorDefaults = useCallback(() => {
    if (!baseBundleRef.current) return;
    clearEditorDraft(baseBundleRef.current.config.siteId);
    setBundle(baseBundleRef.current);
    setUndoStack([]);
    setHasEditorDraft(false);
    setDraftZonePoints([]);
    setDraftShapePoints([]);
    setSelectedZoneId(null);
    setSelectedShapeId(null);
    setSelectedIconId(null);
    setRadialTarget(null);
    setEditorFormMode(null);
    setRelocatingStopId(null);
    setSaveNotice("All unsaved changes cleared");
  }, [baseBundleRef, setBundle]);

  const handleSaveAndCloseForm = useCallback(() => {
    if (bundle) {
      saveEditorDraft(bundle);
      setHasEditorDraft(true);
    }
    setEditorFormMode(null);
  }, [bundle]);

  const handleCloseForm = useCallback(() => {
    setEditorFormMode(null);
    setRelocatingStopId(null);
  }, []);

  return {
    editorCapability,
    setEditorCapability,
    studioModalOpen,
    setStudioModalOpen,
    editorMode,
    setEditorMode,
    editorTool,
    setEditorTool,
    activeStampIcon,
    setActiveStampIcon,
    editorFormMode,
    setEditorFormMode,
    radialTarget,
    setRadialTarget,
    selectedRouteNodeIndex,
    setSelectedRouteNodeIndex,
    selectedShapeId,
    setSelectedShapeId,
    selectedIconId,
    setSelectedIconId,
    draftShapePoints,
    setDraftShapePoints,
    selectedZoneId,
    setSelectedZoneId,
    draftZonePoints,
    setDraftZonePoints,
    relocatingStopId,
    setRelocatingStopId,
    hasEditorDraft,
    setHasEditorDraft,
    undoCount: undoStack.length,
    canUndo:
      undoStack.length > 0 ||
      draftShapePoints.length > 0 ||
      draftZonePoints.length > 0,
    isSaving,
    saveNotice,
    handleUndo,
    handleSaveToServer,
    handleToggleEditorMode,
    handleSelectEditorTool,
    handleOpenDetailsForm,
    handleUpdateStop,
    handleToggleStopMode,
    handleDeleteStop,
    handleUpdateRoute,
    handleRouteClick,
    createShapeFromDraft,
    handleInsertShapeVertex,
    handleToggleShapePolygonKind,
    handleUpdateIconStamp,
    handleRotateIconStamp,
    handleDeleteIconStamp,
    handleUpdateShape,
    handleMoveShapeVertex,
    handleDeleteShape,
    handleMoveRouteNode,
    handleInsertRouteNode,
    handleUpdateRouteNode,
    handleMoveRouteNodeOrder,
    handleDeleteRouteNode,
    handleUndoRoutePoint,
    handleReverseRoute,
    handleSyncRouteFromStops,
    handleClearRoute,
    handleQuickBoxZone,
    handleFinishZone,
    handleUpdateZone,
    handleDeleteZone,
    handleDeleteElevationPoint,
    handleEditorMapClick,
    handleExportEditorJson,
    handleResetEditorDefaults,
    handleSaveAndCloseForm,
    handleCloseForm
  };
}
