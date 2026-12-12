import { useEffect, useState, type ChangeEvent } from "react";
import { useAuthSession } from "@nepal-in-motion/auth";
import {
  isWalksAdmin,
  type ElevationPoint,
  type RelevantAppLink
} from "@nepal-in-motion/shared";
import { StudioRolesTab } from "./StudioRolesTab";
import {
  buildOpenEditUrl,
  type StoredEditorCapability
} from "../../lib/editorAuth";
import {
  createNewSiteBundle,
  saveCustomSiteBundle
} from "../../lib/editorStorage";
import {
  CloseIcon,
  CopyIcon,
  MountainIcon,
  ShareIcon,
  ShieldIcon
} from "../icons";

export interface StudioAdminModalProps {
  isOpen: boolean;
  initialTab?: "share" | "new_site" | "roles";
  currentSiteId: string;
  capability: StoredEditorCapability | null;
  onCapabilityChange: (cap: StoredEditorCapability | null) => void;
  onSiteCreated: (siteId: string) => void;
  onClose: () => void;
}

const labelStyle = {
  display: "flex",
  flexDirection: "column" as const,
  gap: "4px",
  fontSize: "0.75rem",
  fontWeight: 700,
  color: "var(--color-ink-muted)"
};

const inputStyle = {
  width: "100%",
  padding: "8px 10px",
  borderRadius: "var(--radius-sm)",
  border: "1px solid var(--color-border-strong)",
  backgroundColor: "var(--color-bg-card)",
  color: "var(--color-ink)",
  fontSize: "0.875rem",
  fontFamily: "var(--font-sans)"
};

function parseElevationCsv(raw: string): ElevationPoint[] {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const out: ElevationPoint[] = [];
  for (let i = 0; i < lines.length; i += 1) {
    const parts = lines[i].split(/[,\s]+/).map((p) => Number.parseFloat(p));
    if (parts.length >= 3 && parts.every((n) => Number.isFinite(n))) {
      out.push({
        id: `elev-${Date.now()}-${i}`,
        label: `Peak ${i + 1} (${Math.round(parts[2])}m)`,
        coords: [parts[0], parts[1]],
        elevationMeters: parts[2],
        radiusMeters: parts[3] && parts[3] > 10 ? parts[3] : 90
      });
    }
  }
  return out;
}

function parseRelevantApps(raw: string): RelevantAppLink[] {
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, i) => {
      const [name, url, category] = line.split("|").map((s) => s.trim());
      return {
        id: `app-${Date.now()}-${i}`,
        name: name || "Companion App",
        url: url && /^https?:\/\//i.test(url) ? url : "https://nepalinmotion.com",
        category: category || "App"
      };
    });
}

export function StudioAdminModal({
  isOpen,
  initialTab = "share",
  currentSiteId,
  onSiteCreated,
  onClose
}: StudioAdminModalProps) {
  const { user: authUser, configured: authConfigured } = useAuthSession();
  const isAdmin = !authConfigured || isWalksAdmin(authUser?.walksRole);
  const [tab, setTab] = useState<"share" | "new_site" | "roles">(initialTab);

  useEffect(() => {
    if (isOpen) {
      setTab(initialTab);
    }
  }, [initialTab, isOpen]);

  // Open shareable edit link state (no authorization required)
  const [shareScope, setShareScope] = useState<string>(currentSiteId || "*");
  const [generatedLink, setGeneratedLink] = useState<string>(() =>
    buildOpenEditUrl(currentSiteId || "*")
  );
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setGeneratedLink(buildOpenEditUrl(shareScope));
    setCopied(false);
  }, [shareScope]);

  // New Site creator state
  const [siteName, setSiteName] = useState("");
  const [siteSlug, setSiteSlug] = useState("");
  const [tagline, setTagline] = useState("");
  const [imageDataUrl, setImageDataUrl] = useState<string>("");
  const [imageDims, setImageDims] = useState<{ w: number; h: number }>({
    w: 1600,
    h: 1200
  });
  const [north, setNorth] = useState("27.7235");
  const [south, setSouth] = useState("27.7195");
  const [west, setWest] = useState("85.3595");
  const [east, setEast] = useState("85.3645");
  const [northBearingDeg, setNorthBearingDeg] = useState(0);
  const [tilt25dDeg, setTilt25dDeg] = useState(0);
  const [elevationCsv, setElevationCsv] = useState(
    "27.7215, 85.3620, 1365, 110"
  );
  const [relevantAppsRaw, setRelevantAppsRaw] = useState(
    "Nepal in Motion Portal | https://nepalinmotion.com | Companion"
  );
  const [defaultAudioUrl, setDefaultAudioUrl] = useState("");
  const [createError, setCreateError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleGenerateShareLink = () => {
    setCopied(false);
    setGeneratedLink(buildOpenEditUrl(shareScope));
  };

  const handleImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result ?? "");
      setImageDataUrl(dataUrl);
      const img = new Image();
      img.onload = () => {
        if (img.naturalWidth > 0 && img.naturalHeight > 0) {
          setImageDims({ w: img.naturalWidth, h: img.naturalHeight });
        }
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleCreateSite = () => {
    setCreateError(null);
    const cleanedSlug = (siteSlug || siteName)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    if (!cleanedSlug || !siteName.trim()) {
      setCreateError("Please enter a Site Name and valid URL slug.");
      return;
    }
    const n = Number.parseFloat(north);
    const s = Number.parseFloat(south);
    const w = Number.parseFloat(west);
    const e = Number.parseFloat(east);
    if (![n, s, w, e].every(Number.isFinite) || n <= s || e <= w) {
      setCreateError(
        "Grid bounds must be valid coordinates with North > South and East > West."
      );
      return;
    }

    const escapedSiteName = siteName
      .trim()
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;");
    const fallbackSvg =
      "data:image/svg+xml;charset=utf-8," +
      encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1200" viewBox="0 0 1600 1200"><rect width="1600" height="1200" fill="#F5EFE0"/><rect x="40" y="40" width="1520" height="1120" fill="none" stroke="#8C7352" stroke-width="4" stroke-dasharray="14 8"/><text x="800" y="600" text-anchor="middle" font-family="Georgia,serif" font-size="42" fill="#5D4B3B">${escapedSiteName}</text></svg>`
      );

    const bundle = createNewSiteBundle({
      siteId: cleanedSlug,
      name: siteName.trim(),
      shortName: siteName.trim().split(" ")[0] || siteName.trim(),
      tagline: tagline.trim(),
      imageDataUrl: imageDataUrl || fallbackSvg,
      imageWidth: imageDims.w,
      imageHeight: imageDims.h,
      north: n,
      south: s,
      west: w,
      east: e,
      northBearingDeg,
      tilt25dDeg,
      elevationPoints: parseElevationCsv(elevationCsv),
      relevantApps: parseRelevantApps(relevantAppsRaw),
      defaultAudioUrl: defaultAudioUrl || undefined
    });

    saveCustomSiteBundle(bundle);
    onSiteCreated(cleanedSlug);
    onClose();
  };

  return (
    <div
      className="modal-backdrop"
      data-testid="studio-admin-modal"
      onClick={onClose}
    >
      <div
        className="modal-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="studio-admin-modal-title"
        style={{ maxWidth: "560px" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
            marginBottom: "12px"
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <ShieldIcon size={20} style={{ color: "var(--color-crimson)" }} />
            <h2
              id="studio-admin-modal-title"
              style={{ fontSize: "1.15rem", margin: 0 }}
            >
              Heritage Map Studio
            </h2>
          </div>
          <button
            type="button"
            className="icon-btn"
            data-testid="close-studio-modal"
            onClick={onClose}
            aria-label="Close studio modal"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        {/* Tabs */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "8px",
            marginBottom: "14px"
          }}
        >
          <button
            type="button"
            data-testid="studio-tab-share"
            aria-pressed={tab === "share"}
            onClick={() => setTab("share")}
            className={`btn ${tab === "share" ? "btn-primary" : "btn-secondary"}`}
            style={{ fontSize: "0.82rem", padding: "8px 10px" }}
          >
            <ShareIcon size={15} />
            <span>Share Edit Link</span>
          </button>
          <button
            type="button"
            data-testid="studio-tab-new-site"
            aria-pressed={tab === "new_site"}
            onClick={() => setTab("new_site")}
            className={`btn ${tab === "new_site" ? "btn-primary" : "btn-secondary"}`}
            style={{ fontSize: "0.82rem", padding: "8px 10px" }}
          >
            <MountainIcon size={15} />
            <span>+ Add New Site</span>
          </button>
          {isAdmin ? (
            <button
              type="button"
              data-testid="studio-tab-roles"
              aria-pressed={tab === "roles"}
              onClick={() => setTab("roles")}
              className={`btn ${tab === "roles" ? "btn-primary" : "btn-secondary"}`}
              style={{ fontSize: "0.82rem", padding: "8px 10px" }}
            >
              <ShieldIcon size={15} />
              <span>Roles</span>
            </button>
          ) : null}
        </div>

        {tab === "roles" ? <StudioRolesTab /> : null}

        {/* TAB 1: OPEN SHAREABLE EDIT LINK */}
        {tab === "share" ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <p style={{ margin: 0, fontSize: "0.84rem", color: "var(--color-ink-muted)" }}>
              Editing is open to everyone — no login, key, or authorization is
              required. Share this link so anyone can jump straight into Editor
              Mode.
            </p>

            <label style={labelStyle}>
              <span>Site to Edit</span>
              <select
                data-testid="studio-share-scope"
                value={shareScope}
                onChange={(e) => setShareScope(e.target.value)}
                style={inputStyle}
              >
                <option value={currentSiteId}>
                  Current site ({currentSiteId})
                </option>
                <option value="*">All sites (Pashupatinath default)</option>
              </select>
            </label>

            <button
              type="button"
              className="btn btn-teal"
              data-testid="studio-generate-link-btn"
              onClick={handleGenerateShareLink}
            >
              <ShareIcon size={16} />
              <span>Refresh Edit Link</span>
            </button>

            <div
              data-testid="studio-generated-link-box"
              style={{
                padding: "10px",
                borderRadius: "var(--radius-sm)",
                backgroundColor: "var(--color-bg-cream)",
                border: "1px solid var(--color-border-strong)",
                display: "flex",
                flexDirection: "column",
                gap: "6px"
              }}
            >
              <span style={{ fontSize: "0.75rem", fontWeight: 700 }}>
                Open Edit Link (no authorization needed):
              </span>
              <code
                data-testid="studio-generated-link-url"
                style={{
                  fontSize: "0.75rem",
                  wordBreak: "break-all",
                  backgroundColor: "var(--color-bg-card)",
                  padding: "6px",
                  borderRadius: "4px"
                }}
              >
                {generatedLink}
              </code>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  void navigator.clipboard?.writeText(generatedLink);
                  setCopied(true);
                }}
                style={{ fontSize: "0.78rem", padding: "6px 10px" }}
              >
                <CopyIcon size={14} />
                <span>{copied ? "Copied Link!" : "Copy Share Link"}</span>
              </button>
            </div>
          </div>
        ) : null}

        {/* TAB 2: ADD NEW HERITAGE SITE WITH 2D MAP, GRID REF, NORTH & ELEVATION */}
        {tab === "new_site" ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
              <label style={labelStyle}>
                <span>Site Name</span>
                <input
                  type="text"
                  data-testid="new-site-name"
                  value={siteName}
                  onChange={(e) => {
                    setSiteName(e.target.value);
                    if (!siteSlug) {
                      setSiteSlug(
                        e.target.value
                          .toLowerCase()
                          .replace(/[^a-z0-9]+/g, "-")
                          .replace(/^-+|-+$/g, "")
                      );
                    }
                  }}
                  placeholder="e.g. Boudhanath Stupa"
                  style={inputStyle}
                />
              </label>
              <label style={labelStyle}>
                <span>URL Slug</span>
                <input
                  type="text"
                  data-testid="new-site-slug"
                  value={siteSlug}
                  onChange={(e) => setSiteSlug(e.target.value)}
                  placeholder="boudhanath-custom"
                  style={inputStyle}
                />
              </label>
            </div>

            <label style={labelStyle}>
              <span>Tagline</span>
              <input
                type="text"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                placeholder="Self-guided kora & monastery stories"
                style={inputStyle}
              />
            </label>

            <label style={labelStyle}>
              <span>2D Base Map Image (JPG / PNG / WebP / SVG)</span>
              <input
                type="file"
                accept="image/*"
                data-testid="new-site-image-input"
                onChange={handleImageUpload}
                style={inputStyle}
              />
              {imageDataUrl ? (
                <span style={{ fontSize: "0.72rem", color: "var(--color-teal-dark)" }}>
                  Loaded {imageDims.w}×{imageDims.h}px (uncropped aspect preserved)
                </span>
              ) : null}
            </label>

            {/* Grid Reference / Lat-Lng Bounds */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
              <label style={labelStyle}>
                <span>North Lat</span>
                <input
                  type="number"
                  step="0.0001"
                  data-testid="new-site-north"
                  value={north}
                  onChange={(e) => setNorth(e.target.value)}
                  style={inputStyle}
                />
              </label>
              <label style={labelStyle}>
                <span>South Lat</span>
                <input
                  type="number"
                  step="0.0001"
                  data-testid="new-site-south"
                  value={south}
                  onChange={(e) => setSouth(e.target.value)}
                  style={inputStyle}
                />
              </label>
              <label style={labelStyle}>
                <span>West Lng</span>
                <input
                  type="number"
                  step="0.0001"
                  data-testid="new-site-west"
                  value={west}
                  onChange={(e) => setWest(e.target.value)}
                  style={inputStyle}
                />
              </label>
              <label style={labelStyle}>
                <span>East Lng</span>
                <input
                  type="number"
                  step="0.0001"
                  data-testid="new-site-east"
                  value={east}
                  onChange={(e) => setEast(e.target.value)}
                  style={inputStyle}
                />
              </label>
            </div>

            {/* North Bearing & 2.5D Elevation Tilt */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
              <label style={labelStyle}>
                <span>North Direction ({northBearingDeg}°)</span>
                <input
                  type="range"
                  data-testid="new-site-north-bearing"
                  min={-180}
                  max={180}
                  step={5}
                  value={northBearingDeg}
                  onChange={(e) => setNorthBearingDeg(Number(e.target.value))}
                />
              </label>
              <label style={labelStyle}>
                <span>2.5D Tilt ({tilt25dDeg}°)</span>
                <input
                  type="range"
                  min={0}
                  max={35}
                  step={5}
                  value={tilt25dDeg}
                  onChange={(e) => setTilt25dDeg(Number(e.target.value))}
                />
              </label>
            </div>

            <label style={labelStyle}>
              <span>Elevation Data (CSV: lat, lng, meters, radiusMeters)</span>
              <textarea
                rows={2}
                data-testid="new-site-elevation-csv"
                value={elevationCsv}
                onChange={(e) => setElevationCsv(e.target.value)}
                placeholder="27.7215, 85.3620, 1365, 110"
                style={inputStyle}
              />
            </label>

            <label style={labelStyle}>
              <span>Intro Audio File (optional MP3/WAV resource)</span>
              <input
                type="file"
                accept="audio/*"
                data-testid="new-site-audio-input"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    setDefaultAudioUrl(URL.createObjectURL(file));
                  }
                }}
                style={inputStyle}
              />
            </label>

            <label style={labelStyle}>
              <span>Relevant Apps / Links (Name | URL | Category)</span>
              <textarea
                rows={2}
                data-testid="new-site-relevant-apps"
                value={relevantAppsRaw}
                onChange={(e) => setRelevantAppsRaw(e.target.value)}
                placeholder="Nepal in Motion Portal | https://nepalinmotion.com | Companion"
                style={inputStyle}
              />
            </label>

            {createError ? (
              <p
                role="alert"
                style={{
                  margin: 0,
                  color: "var(--color-crimson)",
                  fontSize: "0.8rem",
                  fontWeight: 600
                }}
              >
                {createError}
              </p>
            ) : null}

            <button
              type="button"
              className="btn btn-primary"
              data-testid="new-site-create-btn"
              onClick={handleCreateSite}
            >
              Create Site &amp; Open Map Editor
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
