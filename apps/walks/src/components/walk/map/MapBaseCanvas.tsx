import type { CSSProperties } from "react";
import type { SiteConfig } from "@nepal-in-motion/shared";

export interface VisibleTile {
  z: number;
  x: number;
  y: number;
  url: string;
}

export interface MapBaseCanvasProps {
  config: SiteConfig;
  worldSize: number;
  offsetX: number;
  offsetY: number;
  viewport: { width: number; height: number };
  visibleTiles: VisibleTile[];
  tileRenderedSize: number;
  vectorMap: { size: number; innerHtml: string } | null;
  overlayRect: {
    left: number;
    top: number;
    width: number;
    height: number;
  } | null;
  overlayVisible: boolean;
  overlayOpacity: number;
  vectorLabelOpacity?: number;
}

export function MapBaseCanvas({
  config,
  worldSize,
  offsetX,
  offsetY,
  viewport,
  visibleTiles,
  tileRenderedSize,
  vectorMap,
  overlayRect,
  overlayVisible,
  overlayOpacity,
  vectorLabelOpacity = 1
}: MapBaseCanvasProps) {
  return (
    <>
      {/* Transformed Map Tile Fallback Layer */}
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: worldSize,
          height: worldSize,
          transform: `translate3d(${offsetX}px, ${offsetY}px, 0)`,
          willChange: "transform",
          zIndex: 1
        }}
      >
        {visibleTiles.map((tile) => (
          // biome-ignore lint/performance/noImgElement: dynamic tiled map canvas uses raw tile images with absolute positioning
          <img
            key={`${tile.z}-${tile.x}-${tile.y}`}
            src={tile.url}
            alt=""
            draggable={false}
            decoding="async"
            style={{
              position: "absolute",
              left: tile.x * tileRenderedSize,
              top: tile.y * tileRenderedSize,
              width: tileRenderedSize + 0.5,
              height: tileRenderedSize + 0.5,
              pointerEvents: "none",
              display: "block"
            }}
          />
        ))}
      </div>

      {/* Crisp Infinite-Resolution Vector 2.5D Layer (viewport-clipped for sharp high-DPI zoom) */}
      {vectorMap ? (
        <svg
          data-testid="vector-heritage-map"
          className="vector-heritage-map"
          aria-hidden="true"
          width={viewport.width}
          height={viewport.height}
          viewBox={`${((-offsetX / worldSize) * vectorMap.size).toFixed(3)} ${((-offsetY / worldSize) * vectorMap.size).toFixed(3)} ${((viewport.width / worldSize) * vectorMap.size).toFixed(3)} ${((viewport.height / worldSize) * vectorMap.size).toFixed(3)}`}
          preserveAspectRatio="none"
          shapeRendering="geometricPrecision"
          style={
            {
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              pointerEvents: "none",
              display: "block",
              zIndex: 2,
              "--vector-label-opacity": String(vectorLabelOpacity)
            } as CSSProperties
          }
          // biome-ignore lint/security/noDangerouslySetInnerHtml: vectorMap.innerHtml is sanitized by parseAndSanitizeSvg()
          dangerouslySetInnerHTML={{ __html: vectorMap.innerHtml }}
        />
      ) : null}

      {/* Official Georeferenced 2D Map Overlay (non-isolated so multiply blends onto vector map) */}
      {config.officialMapOverlay &&
      overlayRect &&
      overlayVisible &&
      overlayOpacity > 0 ? (
        // biome-ignore lint/performance/noImgElement: georeferenced 2D map overlay uses dynamic runtime bounds and mix-blend-mode
        <img
          data-testid="official-2d-map-overlay"
          src={config.officialMapOverlay.url}
          alt={config.officialMapOverlay.label ?? "Official 2D map overlay"}
          draggable={false}
          decoding="async"
          style={{
            position: "absolute",
            left: offsetX + overlayRect.left,
            top: offsetY + overlayRect.top,
            width: overlayRect.width,
            height: overlayRect.height,
            opacity: overlayOpacity,
            mixBlendMode: overlayOpacity >= 0.95 ? "normal" : "multiply",
            pointerEvents: "none",
            display: "block",
            zIndex: 3
          }}
        />
      ) : null}
    </>
  );
}
