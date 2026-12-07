import type {
  Amenity,
  AmenityCategory,
  MapIconStamp,
  MapShape,
  RestrictedZone,
  RouteDefinition,
  SiteConfig,
  Stop,
  WalkMode
} from "@nepal-invites/shared";
import type { GeoState } from "../../../lib/geolocation";
import type { EditorTool } from "../EditorPanel";

export type RadialTarget =
  | { kind: "stop"; id: string; coords: [number, number] }
  | { kind: "icon"; id: string; coords: [number, number] }
  | { kind: "route_node"; index: number; coords: [number, number] }
  | {
      kind: "route_edge";
      afterIndex: number;
      coords: [number, number];
    }
  | { kind: "shape"; id: string; coords: [number, number] }
  | {
      kind: "shape_edge";
      shapeId: string;
      afterIndex: number;
      coords: [number, number];
    }
  | { kind: "restricted_zone"; id: string; coords: [number, number] };

export interface CameraState {
  centerU: number;
  centerV: number;
  zoom: number;
}

export interface NodeDragState {
  kind: "waypoint" | "stop" | "shape_vertex" | "icon_stamp";
  index?: number;
  stopId?: string;
  shapeId?: string;
  iconId?: string;
  pointerId: number;
  startX: number;
  startY: number;
  moved: boolean;
  longPressed?: boolean;
}

export interface HeritageMapProps {
  config: SiteConfig;
  stops: Stop[];
  activeRoute: RouteDefinition;
  allRoutes?: Record<WalkMode, RouteDefinition>;
  activeMode?: WalkMode;
  amenities: Amenity[];
  activeAmenityCategories: Set<AmenityCategory>;
  focusRequest?: { coords: [number, number]; seq: number } | null;
  selectedStopId: string | null;
  selectedAmenityId: string | null;
  playingStopId: string | null;
  isUnlocked: boolean;
  geoState: GeoState;
  editorMode?: boolean;
  editorTool?: EditorTool;
  itemsListOpen?: boolean;
  onCloseItemsList?: () => void;
  selectedRouteNodeIndex?: number | null;
  selectedShapeId?: string | null;
  selectedIconId?: string | null;
  radialTarget?: RadialTarget | null;
  draftShapePoints?: [number, number][];
  draftZonePoints?: [number, number][];
  onChangeMode?: (mode: WalkMode) => void;
  onToggleAmenityCategory?: (category: AmenityCategory) => void;
  onSelectStop: (stop: Stop) => void;
  onSelectAmenity: (amenity: Amenity) => void;
  onLocateMe: () => void;
  onRestrictedZoneClick?: (zone: RestrictedZone) => void;
  onMapClick?: (coords: [number, number]) => void;
  onRouteClick?: () => void;
  onSelectRouteNode?: (index: number | null) => void;
  onMoveRouteNode?: (index: number, coords: [number, number]) => void;
  onInsertRouteNode?: (afterIndex: number, coords: [number, number]) => void;
  onDeleteRouteNode?: (index: number) => void;
  onMoveStop?: (stopId: string, coords: [number, number]) => void;
  onDeleteStop?: (stopId: string) => void;
  onSelectShape?: (shape: MapShape) => void;
  onCloseDraftShape?: () => void;
  onMoveShapeVertex?: (
    shapeId: string,
    vertexIndex: number,
    coords: [number, number]
  ) => void;
  onInsertShapeVertex?: (
    shapeId: string,
    afterIndex: number,
    coords: [number, number]
  ) => void;
  onToggleShapePolygonKind?: (shapeId: string) => void;
  onDeleteShape?: (shapeId: string) => void;
  onSelectIconStamp?: (icon: MapIconStamp) => void;
  onMoveIconStamp?: (iconId: string, coords: [number, number]) => void;
  onRotateIconStamp?: (iconId: string, deltaDeg: number) => void;
  onDeleteIconStamp?: (iconId: string) => void;
  onDeleteRestrictedZone?: (zoneId: string) => void;
  onDeleteElevationPoint?: (elevId: string) => void;
  onActivateRadial?: (target: RadialTarget | null) => void;
  onOpenDetailsForm?: (target: RadialTarget) => void;
}
