import { useState } from "react";
import type { SiteSearchHit } from "../../hooks/useSiteSearch";
import { CloseIcon, SearchIcon } from "../icons";

export interface SiteSearchBarProps {
  siteShortName: string;
  query: string;
  results: SiteSearchHit[];
  onQueryChange: (value: string) => void;
}

export function SiteSearchBar({
  siteShortName,
  query,
  results,
  onQueryChange
}: SiteSearchBarProps) {
  const [focused, setFocused] = useState(false);

  return (
    <div
      style={{
        position: "relative",
        zIndex: 10,
        pointerEvents: "auto"
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "8px",
          padding: "0 10px",
          minHeight: "38px",
          borderRadius: "var(--radius-pill)",
          backgroundColor: "rgba(255, 253, 249, 0.94)",
          backdropFilter: "blur(10px)",
          WebkitBackdropFilter: "blur(10px)",
          border: "1px solid var(--color-border-strong)",
          boxShadow: "var(--shadow-sm)"
        }}
      >
        <SearchIcon
          size={16}
          style={{ color: "var(--color-ink-muted)", flexShrink: 0 }}
        />
        <input
          type="search"
          data-testid="site-search-input"
          aria-label={`Search ${siteShortName} spots, routes, amenities, guides`}
          placeholder={`Search ${siteShortName} spots, routes, guides...`}
          value={query}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onChange={(e) => onQueryChange(e.target.value)}
          style={{
            flex: 1,
            minWidth: 0,
            border: "none",
            outline: "none",
            background: "transparent",
            color: "var(--color-ink)",
            fontSize: "0.85rem",
            fontFamily: "var(--font-sans)",
            padding: "7px 0"
          }}
        />
        {query ? (
          <button
            type="button"
            aria-label="Clear search"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onQueryChange("")}
            style={{
              border: "none",
              background: "transparent",
              padding: "4px",
              color: "var(--color-ink-muted)",
              display: "inline-flex"
            }}
          >
            <CloseIcon size={15} />
          </button>
        ) : null}
      </div>

      {focused && query.trim().length > 0 ? (
        <div
          data-testid="site-search-results"
          role="listbox"
          aria-label="Search results"
          style={{
            position: "absolute",
            top: "calc(100% + 6px)",
            left: 0,
            right: 0,
            maxHeight: "260px",
            overflowY: "auto",
            borderRadius: "var(--radius-md)",
            backgroundColor: "rgba(255, 253, 249, 0.98)",
            border: "1px solid var(--color-border-strong)",
            boxShadow: "var(--shadow-lg)",
            padding: "6px",
            display: "flex",
            flexDirection: "column",
            gap: "4px",
            zIndex: 35
          }}
        >
          {results.length > 0 ? (
            results.map((hit) => (
              <button
                key={hit.id}
                type="button"
                role="option"
                aria-selected={false}
                data-testid={`search-result-${hit.id}`}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  hit.onSelect();
                  onQueryChange("");
                  setFocused(false);
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "8px",
                  padding: "8px 10px",
                  borderRadius: "var(--radius-sm)",
                  border: "none",
                  backgroundColor: "transparent",
                  textAlign: "left",
                  width: "100%"
                }}
              >
                <span
                  style={{
                    fontSize: "0.84rem",
                    fontWeight: 700,
                    color: "var(--color-ink)"
                  }}
                >
                  {hit.title}
                </span>
                <span
                  style={{
                    fontSize: "0.7rem",
                    fontWeight: 600,
                    color: "var(--color-ink-muted)",
                    textTransform: "capitalize",
                    whiteSpace: "nowrap"
                  }}
                >
                  {hit.subtitle}
                </span>
              </button>
            ))
          ) : (
            <div
              style={{
                padding: "10px",
                fontSize: "0.8rem",
                color: "var(--color-ink-muted)"
              }}
            >
              No matching spots, routes, or guides for &ldquo;{query}&rdquo;.
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
