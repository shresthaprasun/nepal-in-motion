import { useMemo, type ReactNode } from "react";
import type { RouteNode, SiteConfig, Stop } from "@nepal-in-motion/shared";
import {
  CloseIcon,
  EditIcon,
  LayersIcon,
  PlusIcon,
  RotateIcon,
  TrashIcon
} from "../../icons";
import { computeCoordsCentroid, coordsToUV } from "./mapMath";
import type { RadialTarget } from "./mapTypes";

export interface MapRadialMenuProps {
  config: SiteConfig;
  stops: Stop[];
  resolvedRouteNodes: RouteNode[];
  radialTarget: RadialTarget;
  onActivateRadial?: (target: RadialTarget | null) => void;
  onOpenDetailsForm?: (target: RadialTarget) => void;
  onRotateIconStamp?: (iconId: string, deltaDeg: number) => void;
  onDeleteIconStamp?: (iconId: string) => void;
  onDeleteStop?: (stopId: string) => void;
  onDeleteRouteNode?: (index: number) => void;
  onInsertRouteNode?: (afterIndex: number, coords: [number, number]) => void;
  onInsertShapeVertex?: (
    shapeId: string,
    afterIndex: number,
    coords: [number, number]
  ) => void;
  onToggleShapePolygonKind?: (shapeId: string) => void;
  onDeleteShape?: (shapeId: string) => void;
  onDeleteRestrictedZone?: (zoneId: string) => void;
}

export function MapRadialMenu({
  config,
  stops,
  resolvedRouteNodes,
  radialTarget,
  onActivateRadial,
  onOpenDetailsForm,
  onRotateIconStamp,
  onDeleteIconStamp,
  onDeleteStop,
  onDeleteRouteNode,
  onInsertRouteNode,
  onInsertShapeVertex,
  onToggleShapePolygonKind,
  onDeleteShape,
  onDeleteRestrictedZone
}: MapRadialMenuProps) {
  const liveRadialCoords = useMemo<[number, number]>(() => {
    if (radialTarget.kind === "stop") {
      return (
        stops.find((s) => s.id === radialTarget.id)?.coords ?? radialTarget.coords
      );
    }
    if (radialTarget.kind === "icon") {
      return (
        (config.mapIcons ?? []).find((i) => i.id === radialTarget.id)?.coords ??
        radialTarget.coords
      );
    }
    if (radialTarget.kind === "route_node") {
      return (
        resolvedRouteNodes[radialTarget.index]?.coords ?? radialTarget.coords
      );
    }
    if (radialTarget.kind === "shape") {
      const sh = (config.shapes ?? []).find((s) => s.id === radialTarget.id);
      return sh
        ? computeCoordsCentroid(sh.points, radialTarget.coords)
        : radialTarget.coords;
    }
    if (radialTarget.kind === "restricted_zone") {
      const z = config.restrictedZones.find((rz) => rz.id === radialTarget.id);
      return z
        ? computeCoordsCentroid(z.polygon, radialTarget.coords)
        : radialTarget.coords;
    }
    return radialTarget.coords;
  }, [
    config.mapIcons,
    config.restrictedZones,
    config.shapes,
    radialTarget,
    resolvedRouteNodes,
    stops
  ]);

  const liveRadialUV = useMemo(
    () => coordsToUV(liveRadialCoords, config),
    [config, liveRadialCoords]
  );

  const radialActions = useMemo(() => {
    const actions: Array<{
      id: string;
      label: string;
      color: string;
      icon: ReactNode;
      onClick: () => void;
    }> = [];

    if (radialTarget.kind === "icon") {
      actions.push(
        {
          id: "rotate",
          label: "Rotate",
          color: "#1F6E78",
          icon: <RotateIcon size={15} />,
          onClick: () => onRotateIconStamp?.(radialTarget.id, 45)
        },
        {
          id: "form",
          label: "Form",
          color: "#D98A16",
          icon: <EditIcon size={15} />,
          onClick: () => onOpenDetailsForm?.(radialTarget)
        },
        {
          id: "delete",
          label: "Delete",
          color: "#9E2A2B",
          icon: <TrashIcon size={15} />,
          onClick: () => {
            onDeleteIconStamp?.(radialTarget.id);
            onActivateRadial?.(null);
          }
        }
      );
    } else if (radialTarget.kind === "stop") {
      actions.push(
        {
          id: "form",
          label: "Form",
          color: "#D98A16",
          icon: <EditIcon size={15} />,
          onClick: () => onOpenDetailsForm?.(radialTarget)
        },
        {
          id: "delete",
          label: "Delete",
          color: "#9E2A2B",
          icon: <TrashIcon size={15} />,
          onClick: () => {
            onDeleteStop?.(radialTarget.id);
            onActivateRadial?.(null);
          }
        }
      );
    } else if (radialTarget.kind === "route_node") {
      actions.push(
        {
          id: "form",
          label: "Form",
          color: "#D98A16",
          icon: <EditIcon size={15} />,
          onClick: () => onOpenDetailsForm?.(radialTarget)
        },
        {
          id: "delete",
          label: "Delete",
          color: "#9E2A2B",
          icon: <TrashIcon size={15} />,
          onClick: () => {
            onDeleteRouteNode?.(radialTarget.index);
            onActivateRadial?.(null);
          }
        }
      );
    } else if (radialTarget.kind === "route_edge") {
      actions.push(
        {
          id: "add-node",
          label: "+ Node",
          color: "#2E7D32",
          icon: <PlusIcon size={15} />,
          onClick: () => {
            onInsertRouteNode?.(radialTarget.afterIndex, radialTarget.coords);
            onActivateRadial?.(null);
          }
        },
        {
          id: "form",
          label: "Form",
          color: "#D98A16",
          icon: <EditIcon size={15} />,
          onClick: () => onOpenDetailsForm?.(radialTarget)
        }
      );
    } else if (radialTarget.kind === "shape_edge") {
      actions.push(
        {
          id: "add-node",
          label: "+ Node",
          color: "#2E7D32",
          icon: <PlusIcon size={15} />,
          onClick: () => {
            onInsertShapeVertex?.(
              radialTarget.shapeId,
              radialTarget.afterIndex,
              radialTarget.coords
            );
            onActivateRadial?.(null);
          }
        },
        {
          id: "form",
          label: "Form",
          color: "#D98A16",
          icon: <EditIcon size={15} />,
          onClick: () =>
            onOpenDetailsForm?.({
              kind: "shape",
              id: radialTarget.shapeId,
              coords: radialTarget.coords
            })
        }
      );
    } else if (radialTarget.kind === "shape") {
      const sh = (config.shapes ?? []).find((s) => s.id === radialTarget.id);
      if (sh?.geometry === "polygon") {
        actions.push({
          id: "toggle-kind",
          label: sh.polygonKind === "border" ? "Zone" : "Border",
          color: "#1F6E78",
          icon: <LayersIcon size={15} />,
          onClick: () => onToggleShapePolygonKind?.(radialTarget.id)
        });
      }
      actions.push(
        {
          id: "form",
          label: "Form",
          color: "#D98A16",
          icon: <EditIcon size={15} />,
          onClick: () => onOpenDetailsForm?.(radialTarget)
        },
        {
          id: "delete",
          label: "Delete",
          color: "#9E2A2B",
          icon: <TrashIcon size={15} />,
          onClick: () => {
            onDeleteShape?.(radialTarget.id);
            onActivateRadial?.(null);
          }
        }
      );
    } else if (radialTarget.kind === "restricted_zone") {
      actions.push(
        {
          id: "form",
          label: "Form",
          color: "#D98A16",
          icon: <EditIcon size={15} />,
          onClick: () => onOpenDetailsForm?.(radialTarget)
        },
        {
          id: "delete",
          label: "Delete",
          color: "#9E2A2B",
          icon: <TrashIcon size={15} />,
          onClick: () => {
            onDeleteRestrictedZone?.(radialTarget.id);
            onActivateRadial?.(null);
          }
        }
      );
    }

    actions.push({
      id: "close",
      label: "Close",
      color: "#5E564D",
      icon: <CloseIcon size={14} />,
      onClick: () => onActivateRadial?.(null)
    });

    return actions;
  }, [
    config.shapes,
    onActivateRadial,
    onDeleteIconStamp,
    onDeleteRestrictedZone,
    onDeleteRouteNode,
    onDeleteShape,
    onDeleteStop,
    onInsertRouteNode,
    onInsertShapeVertex,
    onOpenDetailsForm,
    onRotateIconStamp,
    onToggleShapePolygonKind,
    radialTarget
  ]);

  if (radialActions.length === 0) return null;

  return (
    <div
      data-testid="radial-edit-menu"
      data-map-control="true"
      role="menu"
      aria-label="Edit item options"
      style={{
        position: "absolute",
        left: `${liveRadialUV.u * 100}%`,
        top: `${liveRadialUV.v * 100}%`,
        transform: "translate(-50%, -50%)",
        zIndex: 28,
        pointerEvents: "none",
        width: "0px",
        height: "0px"
      }}
    >
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: "112px",
          height: "112px",
          transform: "translate(-50%, -50%)",
          borderRadius: "9999px",
          border: "2px dashed rgba(217, 138, 22, 0.7)",
          backgroundColor: "rgba(255, 253, 249, 0.14)",
          pointerEvents: "none"
        }}
      />
      {radialActions.map((act, idx) => {
        const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / radialActions.length;
        const radius = 58;
        const rx = Math.cos(angle) * radius;
        const ry = Math.sin(angle) * radius;
        return (
          <button
            key={act.id}
            type="button"
            role="menuitem"
            data-testid={`radial-action-${act.id}`}
            onClick={(e) => {
              e.stopPropagation();
              act.onClick();
            }}
            style={{
              position: "absolute",
              left: `${rx.toFixed(1)}px`,
              top: `${ry.toFixed(1)}px`,
              transform: "translate(-50%, -50%)",
              pointerEvents: "auto",
              minWidth: "46px",
              minHeight: "46px",
              padding: "4px 6px",
              borderRadius: "9999px",
              backgroundColor: act.color,
              color: "#ffffff",
              border: "2px solid #ffffff",
              boxShadow: "0 3px 10px rgba(30,27,24,0.38)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: "1px",
              fontSize: "0.62rem",
              fontWeight: 800,
              lineHeight: 1.05,
              whiteSpace: "nowrap"
            }}
          >
            {act.icon}
            <span>{act.label}</span>
          </button>
        );
      })}
    </div>
  );
}
