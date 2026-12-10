import type { RouteDefinition, RouteNode, Stop } from "@nepal-in-motion/shared";
import { TrashIcon } from "../../icons";
import { fieldLabelStyle, inputStyle } from "./styles";

export interface RouteFormProps {
  activeRoute: RouteDefinition;
  allStops: Stop[];
  routeNodes: RouteNode[];
  selectedRouteNodeIndex: number | null;
  onUpdateRoute: (patch: Partial<RouteDefinition>) => void;
  onSelectRouteNode: (index: number | null) => void;
  onUpdateRouteNode: (index: number, patch: Partial<RouteNode>) => void;
  onMoveRouteNodeOrder: (index: number, direction: -1 | 1) => void;
  onDeleteRouteNode: (index: number) => void;
  onUndoRoutePoint: () => void;
  onReverseRoute: () => void;
  onSyncRouteFromStops: () => void;
  onClearRoute: () => void;
}

export function RouteForm({
  activeRoute,
  allStops,
  routeNodes,
  selectedRouteNodeIndex,
  onUpdateRoute,
  onSelectRouteNode,
  onUpdateRouteNode,
  onMoveRouteNodeOrder,
  onDeleteRouteNode,
  onUndoRoutePoint,
  onReverseRoute,
  onSyncRouteFromStops,
  onClearRoute
}: RouteFormProps) {
  const selectedNode =
    selectedRouteNodeIndex !== null ? routeNodes[selectedRouteNodeIndex] : null;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
      <div style={fieldLabelStyle}>
        <span>Route Direction Style</span>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
          <button
            type="button"
            data-testid="editor-route-directed"
            aria-pressed={Boolean(activeRoute.directed)}
            onClick={() => onUpdateRoute({ directed: true })}
            style={{
              minHeight: "40px",
              borderRadius: "var(--radius-sm)",
              border: activeRoute.directed
                ? "2px solid var(--color-teal)"
                : "1px solid var(--color-border-strong)",
              backgroundColor: activeRoute.directed
                ? "var(--color-teal-soft)"
                : "var(--color-bg-card)",
              color: activeRoute.directed
                ? "var(--color-teal-dark)"
                : "var(--color-ink)",
              fontSize: "0.82rem",
              fontWeight: 700
            }}
          >
            With Direction (Arrows)
          </button>
          <button
            type="button"
            data-testid="editor-route-undirected"
            aria-pressed={!activeRoute.directed}
            onClick={() => onUpdateRoute({ directed: false })}
            style={{
              minHeight: "40px",
              borderRadius: "var(--radius-sm)",
              border: !activeRoute.directed
                ? "2px solid var(--color-teal)"
                : "1px solid var(--color-border-strong)",
              backgroundColor: !activeRoute.directed
                ? "var(--color-teal-soft)"
                : "var(--color-bg-card)",
              color: !activeRoute.directed
                ? "var(--color-teal-dark)"
                : "var(--color-ink)",
              fontSize: "0.82rem",
              fontWeight: 700
            }}
          >
            Without Direction
          </button>
        </div>
      </div>

      <label style={fieldLabelStyle}>
        <span>Route Subtitle</span>
        <input
          type="text"
          data-testid="editor-route-subtitle"
          value={activeRoute.subtitle}
          onChange={(e) => onUpdateRoute({ subtitle: e.target.value })}
          style={inputStyle}
        />
      </label>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
        <label style={fieldLabelStyle}>
          <span>Duration (min)</span>
          <input
            type="number"
            min={5}
            value={activeRoute.estimatedMinutes}
            onChange={(e) =>
              onUpdateRoute({
                estimatedMinutes: Math.max(1, Number(e.target.value) || 1)
              })
            }
            style={inputStyle}
          />
        </label>
        <label style={fieldLabelStyle}>
          <span>Distance (km)</span>
          <input
            type="number"
            min={0.1}
            step={0.1}
            value={activeRoute.distanceKm}
            onChange={(e) =>
              onUpdateRoute({
                distanceKm: Math.max(0.1, Number(e.target.value) || 0.1)
              })
            }
            style={inputStyle}
          />
        </label>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          fontSize: "0.78rem",
          color: "var(--color-ink-muted)",
          fontWeight: 600
        }}
      >
        <span data-testid="editor-route-point-count">
          {routeNodes.length} nodes on {activeRoute.label} route (
          {routeNodes.filter((n) => n.type === "spot").length} spot-linked ·{" "}
          {routeNodes.filter((n) => n.type === "waypoint").length} turns)
        </span>
      </div>

      {selectedRouteNodeIndex !== null && selectedNode ? (
        <div
          data-testid="editor-selected-route-node"
          style={{
            padding: "10px",
            borderRadius: "var(--radius-sm)",
            backgroundColor: "var(--color-bg-cream)",
            border: "1px solid var(--color-gold)",
            display: "flex",
            flexDirection: "column",
            gap: "8px"
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "8px"
            }}
          >
            <span style={{ fontSize: "0.8rem", fontWeight: 700 }}>
              Node #{selectedRouteNodeIndex + 1} ·{" "}
              {selectedNode.type === "spot"
                ? "Attached to Spot"
                : "Turn / Break Node"}
            </span>
            <button
              type="button"
              onClick={() => onSelectRouteNode(null)}
              style={{
                border: "none",
                background: "transparent",
                fontSize: "0.72rem",
                fontWeight: 700,
                color: "var(--color-ink-muted)"
              }}
            >
              Done
            </button>
          </div>

          <label style={fieldLabelStyle}>
            <span>Node Binding</span>
            <select
              data-testid="editor-route-node-binding"
              value={
                selectedNode.type === "spot" ? selectedNode.stopId ?? "" : ""
              }
              onChange={(e) => {
                const stopId = e.target.value;
                if (!stopId) {
                  onUpdateRouteNode(selectedRouteNodeIndex, {
                    type: "waypoint",
                    stopId: undefined
                  });
                } else {
                  const stop = allStops.find((s) => s.id === stopId);
                  onUpdateRouteNode(selectedRouteNodeIndex, {
                    type: "spot",
                    stopId,
                    coords: stop
                      ? [stop.coords[0], stop.coords[1]]
                      : selectedNode.coords
                  });
                }
              }}
              style={inputStyle}
            >
              <option value="">Turn / Break Waypoint (free)</option>
              {allStops.map((s) => (
                <option key={s.id} value={s.id}>
                  Attach to Stop #{s.order}: {s.title}
                </option>
              ))}
            </select>
          </label>

          <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn btn-secondary"
              data-testid="editor-route-node-up"
              disabled={selectedRouteNodeIndex <= 0}
              onClick={() => onMoveRouteNodeOrder(selectedRouteNodeIndex, -1)}
              style={{ fontSize: "0.75rem", padding: "6px 10px" }}
            >
              ← Earlier
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              data-testid="editor-route-node-down"
              disabled={selectedRouteNodeIndex >= routeNodes.length - 1}
              onClick={() => onMoveRouteNodeOrder(selectedRouteNodeIndex, 1)}
              style={{ fontSize: "0.75rem", padding: "6px 10px" }}
            >
              Later →
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              data-testid="editor-route-delete-node"
              onClick={() => onDeleteRouteNode(selectedRouteNodeIndex)}
              style={{
                fontSize: "0.75rem",
                padding: "6px 10px",
                color: "var(--color-crimson)",
                borderColor: "rgba(158, 42, 43, 0.35)"
              }}
            >
              <TrashIcon size={14} />
              <span>Delete Node</span>
            </button>
          </div>
        </div>
      ) : null}

      {routeNodes.length > 0 ? (
        <div
          data-testid="editor-route-node-list"
          style={{
            display: "flex",
            gap: "5px",
            overflowX: "auto",
            paddingBottom: "2px",
            scrollbarWidth: "thin"
          }}
        >
          {routeNodes.map((node, idx) => {
            const isSel = selectedRouteNodeIndex === idx;
            const linkedStop =
              node.type === "spot" && node.stopId
                ? allStops.find((s) => s.id === node.stopId)
                : null;
            return (
              <button
                key={node.id}
                type="button"
                data-testid={`editor-route-node-chip-${idx}`}
                aria-pressed={isSel}
                onClick={() => onSelectRouteNode(idx)}
                style={{
                  padding: "4px 8px",
                  borderRadius: "9999px",
                  border: isSel
                    ? "1.5px solid var(--color-gold)"
                    : "1px solid var(--color-border-strong)",
                  backgroundColor: isSel
                    ? "var(--color-gold-soft)"
                    : node.type === "spot"
                      ? "var(--color-teal-soft)"
                      : "var(--color-bg-card)",
                  color: "var(--color-ink)",
                  fontSize: "0.72rem",
                  fontWeight: 700,
                  whiteSpace: "nowrap",
                  flexShrink: 0
                }}
              >
                {idx + 1}. {linkedStop ? `Stop #${linkedStop.order}` : "Turn"}
              </button>
            );
          })}
        </div>
      ) : null}

      <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
        <button
          type="button"
          className="btn btn-secondary"
          data-testid="editor-route-undo"
          onClick={onUndoRoutePoint}
          disabled={routeNodes.length === 0}
          style={{ fontSize: "0.78rem", padding: "8px 10px" }}
        >
          Undo Last
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          data-testid="editor-route-reverse"
          onClick={onReverseRoute}
          disabled={routeNodes.length < 2}
          style={{ fontSize: "0.78rem", padding: "8px 10px" }}
        >
          Reverse
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          data-testid="editor-route-sync"
          onClick={onSyncRouteFromStops}
          style={{ fontSize: "0.78rem", padding: "8px 10px" }}
        >
          Sync from Stops
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          data-testid="editor-route-clear"
          onClick={onClearRoute}
          style={{
            fontSize: "0.78rem",
            padding: "8px 10px",
            color: "var(--color-crimson)"
          }}
        >
          Clear
        </button>
      </div>
    </div>
  );
}
