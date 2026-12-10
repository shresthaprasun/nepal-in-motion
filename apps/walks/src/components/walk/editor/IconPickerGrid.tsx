import type { StopIconType } from "@nepal-in-motion/shared";
import { renderHeritageIcon, type MapIconOption } from "../mapIconRegistry";

export interface IconPickerGridProps {
  options: MapIconOption[];
  selectedId: StopIconType | undefined;
  orderNumber?: number;
  allowNone?: boolean;
  testId?: string;
  itemTestIdPrefix?: string;
  minColWidthPx?: number;
  onSelect: (option: MapIconOption | null) => void;
}

export function IconPickerGrid({
  options,
  selectedId,
  orderNumber,
  allowNone = false,
  testId,
  itemTestIdPrefix,
  minColWidthPx = 60,
  onSelect
}: IconPickerGridProps) {
  return (
    <div
      data-testid={testId}
      style={{
        display: "grid",
        gridTemplateColumns: `repeat(auto-fill, minmax(${minColWidthPx}px, 1fr))`,
        gap: "5px"
      }}
    >
      {allowNone ? (
        <button
          type="button"
          data-testid={itemTestIdPrefix ? `${itemTestIdPrefix}-none` : undefined}
          aria-pressed={!selectedId}
          onClick={() => onSelect(null)}
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: "6px 4px",
            borderRadius: "var(--radius-sm)",
            border: !selectedId
              ? "2px solid var(--color-crimson)"
              : "1px solid var(--color-border-strong)",
            backgroundColor: !selectedId
              ? "var(--color-crimson-soft)"
              : "var(--color-bg-card)",
            color: !selectedId ? "var(--color-crimson)" : "var(--color-ink)",
            fontSize: "0.68rem",
            fontWeight: 700
          }}
        >
          <span>—</span>
          <span>None</span>
        </button>
      ) : null}

      {options.map((opt) => {
        const isSelected = selectedId === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            data-testid={
              itemTestIdPrefix ? `${itemTestIdPrefix}-${opt.id}` : undefined
            }
            aria-pressed={isSelected}
            onClick={() => onSelect(opt)}
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: "2px",
              padding: "6px 4px",
              borderRadius: "var(--radius-sm)",
              border: isSelected
                ? "2px solid var(--color-crimson)"
                : "1px solid var(--color-border-strong)",
              backgroundColor: isSelected
                ? "var(--color-crimson-soft)"
                : "var(--color-bg-card)",
              color: isSelected ? "var(--color-crimson)" : "var(--color-ink)",
              fontSize: "0.68rem",
              fontWeight: 700
            }}
          >
            {renderHeritageIcon(opt.id, 15, orderNumber)}
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
