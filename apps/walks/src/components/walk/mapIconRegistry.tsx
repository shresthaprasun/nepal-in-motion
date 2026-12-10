import type { StopIconType } from "@nepal-in-motion/shared";
import {
  BellIcon,
  BridgeIcon,
  ChaityaIcon,
  CoffeeIcon,
  FlameIcon,
  GateIcon,
  GhatIcon,
  PagodaIcon,
  PineIcon,
  RestroomIcon,
  ShoeStandIcon,
  StarIcon,
  TempleIcon,
  TreeIcon,
  WarningIcon,
  WaterIcon
} from "../icons";

export interface MapIconOption {
  id: StopIconType;
  label: string;
  defaultColor: string;
}

export const MAP_ICON_OPTIONS: MapIconOption[] = [
  { id: "number", label: "Number", defaultColor: "#1E1B18" },
  { id: "temple", label: "Temple", defaultColor: "#9E2A2B" },
  { id: "pagoda", label: "Pagoda", defaultColor: "#B87314" },
  { id: "tree", label: "Tree", defaultColor: "#2E7D32" },
  { id: "pine", label: "Pine", defaultColor: "#1B5E20" },
  { id: "bridge", label: "Bridge", defaultColor: "#6E5A40" },
  { id: "chaitya", label: "Chaitya", defaultColor: "#8C6D46" },
  { id: "ghat", label: "Ghat", defaultColor: "#1F6E78" },
  { id: "gate", label: "Gate", defaultColor: "#9E2A2B" },
  { id: "bell", label: "Bell", defaultColor: "#D98A16" },
  { id: "flame", label: "Aarati", defaultColor: "#D97B24" },
  { id: "water", label: "Water", defaultColor: "#1F6E78" },
  { id: "shoe_stand", label: "Shoes", defaultColor: "#5E564D" },
  { id: "restroom", label: "Restroom", defaultColor: "#1F6E78" },
  { id: "coffee", label: "Cafe", defaultColor: "#8F5705" },
  { id: "warning", label: "Caution", defaultColor: "#9E2A2B" },
  { id: "star", label: "Highlight", defaultColor: "#D98A16" }
];

export const STAMP_ICON_OPTIONS = MAP_ICON_OPTIONS.filter(
  (o) => o.id !== "number"
);

export function renderHeritageIcon(
  icon: StopIconType | undefined,
  size = 16,
  orderFallback?: number
) {
  switch (icon) {
    case "temple":
      return <TempleIcon size={size} />;
    case "pagoda":
      return <PagodaIcon size={size} />;
    case "tree":
      return <TreeIcon size={size} />;
    case "pine":
      return <PineIcon size={size} />;
    case "bridge":
      return <BridgeIcon size={size} />;
    case "chaitya":
      return <ChaityaIcon size={size} />;
    case "ghat":
      return <GhatIcon size={size} />;
    case "gate":
      return <GateIcon size={size} />;
    case "bell":
      return <BellIcon size={size} />;
    case "flame":
      return <FlameIcon size={size} />;
    case "water":
      return <WaterIcon size={size} />;
    case "shoe_stand":
      return <ShoeStandIcon size={size} />;
    case "restroom":
      return <RestroomIcon size={size} />;
    case "coffee":
      return <CoffeeIcon size={size} />;
    case "warning":
      return <WarningIcon size={size} />;
    case "star":
      return <StarIcon size={size} />;
    case "number":
    default:
      return <span>{orderFallback ?? "#"}</span>;
  }
}
