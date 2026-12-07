import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  resolveRouteNodes,
  type Amenity,
  type AmenityCategory,
  type Stop,
  type WalkMode
} from "@nepal-invites/shared";
import {
  CheckCircleIcon,
  CopyIcon,
  OfflineIcon,
  TempleIcon,
  WarningIcon
} from "../components/icons";
import { AudioPlayerBar } from "../components/walk/AudioPlayerBar";
import { EditorPanel, EditorToolbar } from "../components/walk/EditorPanel";
import { EtiquetteModal } from "../components/walk/EtiquetteModal";
import { HeritageMap } from "../components/walk/HeritageMap";
import { PaywallModal } from "../components/walk/PaywallModal";
import { SiteHeader } from "../components/walk/SiteHeader";
import { SiteSearchBar } from "../components/walk/SiteSearchBar";
import { StopInspector } from "../components/walk/StopInspector";
import { StudioAdminModal } from "../components/walk/StudioAdminModal";
import { useSiteEditor } from "../hooks/useSiteEditor";
import { useSiteSearch } from "../hooks/useSiteSearch";
import { trackEvent } from "../lib/analytics";
import { useAudioEngine } from "../lib/audioEngine";
import { canEditSite, resolveEditorCapability } from "../lib/editorAuth";
import { applyEditorDraft, loadEditorDraft } from "../lib/editorStorage";
import {
  getAffiliateRef,
  processUrlEntitlement
} from "../lib/entitlementClient";
import {
  requestCurrentPosition,
  watchSitePosition,
  type GeoState
} from "../lib/geolocation";
import {
  cacheRemainingUnlockedAudio,
  getOfflineMetadata,
  isOfflineSaved,
  type OfflineSiteMetadata
} from "../lib/offlineCache";
import { Link, useLocation, useNavigate, useParams } from "../lib/router";
import {
  loadSiteBundle,
  SiteNotFoundError,
  type SiteBundle
} from "../lib/siteLoader";

export function SiteWalkPage() {
  const { siteId = "pashupati" } = useParams<{ siteId?: string }>();
  const location = useLocation();
  const navigate = useNavigate();

  const [bundle, setBundle] = useState<SiteBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [mode, setMode] = useState<WalkMode>("sightseeing");
  const [activeAmenityCategories, setActiveAmenityCategories] = useState<
    Set<AmenityCategory>
  >(() => new Set());

  const [displayStopId, setDisplayStopId] = useState<string | null>(null);
  const [selectedAmenity, setSelectedAmenity] = useState<Amenity | null>(null);
  const [inspectorOpen, setInspectorOpen] = useState(false);

  const [etiquetteOpen, setEtiquetteOpen] = useState(false);
  const [paywallOpen, setPaywallOpen] = useState(false);

  const [isUnlocked, setIsUnlocked] = useState(true);
  const [unlockToastMagicLink, setUnlockToastMagicLink] = useState<
    string | null
  >(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const [offlineMeta, setOfflineMeta] = useState<OfflineSiteMetadata | null>(
    null
  );
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== "undefined" ? navigator.onLine : true
  );

  const [geoState, setGeoState] = useState<GeoState>({
    status: "watching",
    coords: null,
    accuracyMeters: null
  });
  const [awayBannerDismissed, setAwayBannerDismissed] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [itemsListOpen, setItemsListOpen] = useState(false);
  const [focusRequest, setFocusRequest] = useState<{
    coords: [number, number];
    seq: number;
  } | null>(null);

  const baseBundleRef = useRef<SiteBundle | null>(null);
  const unlockedTokenRef = useRef<string | null>(null);

  const handleEnterEditorMode = useCallback(() => {
    setInspectorOpen(false);
    setSelectedAmenity(null);
  }, []);

  const {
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
    undoCount,
    canUndo,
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
    handleResetEditorDefaults,
    handleSaveAndCloseForm,
    handleCloseForm
  } = useSiteEditor({
    bundle,
    setBundle,
    baseBundleRef,
    mode,
    displayStopId,
    setDisplayStopId,
    onEnterEditorMode: handleEnterEditorMode
  });

  // Online / offline network status listener
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  // Load site bundle from config pack
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setNotFound(false);
    setLoadError(null);
    setBundle(null);
    setInspectorOpen(false);
    setSelectedAmenity(null);
    setAwayBannerDismissed(true);

    loadSiteBundle(siteId)
      .then((loaded) => {
        if (cancelled) return;
        baseBundleRef.current = loaded;
        const savedDraft = loadEditorDraft(loaded.config.siteId);
        const effective = applyEditorDraft(loaded, savedDraft);
        setHasEditorDraft(Boolean(savedDraft));
        setBundle(effective);
        setLoading(false);

        const initialRoute = effective.routes.sightseeing;
        const firstStopId =
          initialRoute?.stopIds[0] ?? effective.stops[0]?.id ?? null;
        setDisplayStopId(firstStopId);
        setOfflineMeta(getOfflineMetadata(effective.config.siteId));

        trackEvent("map_view", {
          siteId: effective.config.siteId,
          ref: getAffiliateRef()
        });
      })
      .catch((err) => {
        if (cancelled) return;
        setLoading(false);
        if (err instanceof SiteNotFoundError) {
          setNotFound(true);
        } else {
          setLoadError(
            err instanceof Error ? err.message : "Failed to load heritage walk."
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [siteId]);

  // Process URL ?session_id= / ?token= / stored entitlement (monetization disabled: all stops unlocked)
  useEffect(() => {
    let cancelled = false;
    processUrlEntitlement(siteId, location.search).then((res) => {
      if (cancelled) return;
      setIsUnlocked(true);
      if (
        res.justUnlocked &&
        res.magicLink &&
        res.token &&
        unlockedTokenRef.current !== res.token
      ) {
        unlockedTokenRef.current = res.token;
        setUnlockToastMagicLink(res.magicLink);
        setCopiedLink(false);
        trackEvent("pass_unlock", {
          siteId,
          ref: getAffiliateRef()
        });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [siteId, location.search]);

  // Process passwordless editor capability (?edit=1 / ?edit_token= / ?admin_key= / stored)
  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams(location.search);
    if (params.get("edit") === "1") {
      setEditorMode(true);
    }
    resolveEditorCapability(siteId, location.search).then((res) => {
      if (cancelled) return;
      setEditorCapability(res.capability);
      if (res.justActivatedFromLink && canEditSite(res.capability, siteId)) {
        setEditorMode(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [siteId, location.search]);

  // Automatically download remaining audio when unlocked and offline mode is enabled
  useEffect(() => {
    if (!bundle || !isUnlocked) return;
    if (!isOfflineSaved(bundle.config.siteId)) return;

    let cancelled = false;
    cacheRemainingUnlockedAudio(bundle)
      .then((updated) => {
        if (!cancelled && updated) {
          setOfflineMeta(updated);
        }
      })
      .catch(() => {
        // Ignore background cache failures when offline
      });

    return () => {
      cancelled = true;
    };
  }, [bundle, isUnlocked]);

  // Geolocation watcher
  useEffect(() => {
    if (!bundle) return;
    const stopWatch = watchSitePosition(bundle.config.geoBounds, (nextGeo) => {
      setGeoState(nextGeo);
    });
    return stopWatch;
  }, [bundle]);

  const stopMap = useMemo(() => {
    const map = new Map<string, Stop>();
    if (!bundle) return map;
    for (const stop of bundle.stops) {
      map.set(stop.id, stop);
    }
    return map;
  }, [bundle]);

  const activeRoute = bundle ? bundle.routes[mode] : null;

  const activeRouteNodes = useMemo(
    () => (bundle && activeRoute ? resolveRouteNodes(activeRoute, bundle.stops) : []),
    [activeRoute, bundle]
  );

  const routeStops = useMemo(() => {
    if (!activeRoute) return [];
    return activeRoute.stopIds
      .map((id) => stopMap.get(id))
      .filter((s): s is Stop => Boolean(s));
  }, [activeRoute, stopMap]);

  const displayStop = useMemo(() => {
    if (displayStopId && stopMap.has(displayStopId)) {
      return stopMap.get(displayStopId) ?? null;
    }
    return routeStops[0] ?? bundle?.stops[0] ?? null;
  }, [bundle?.stops, displayStopId, routeStops, stopMap]);

  const handleFocusCoords = useCallback((coords: [number, number]) => {
    setFocusRequest({ coords, seq: Date.now() });
  }, []);

  const handleSearchSelectStop = useCallback((id: string) => {
    setDisplayStopId(id);
    setSelectedAmenity(null);
    setInspectorOpen(true);
  }, []);

  const handleSearchSelectAmenity = useCallback((amenity: Amenity) => {
    setSelectedAmenity(amenity);
    setInspectorOpen(true);
  }, []);

  const handleEnableAmenityCategory = useCallback((category: AmenityCategory) => {
    setActiveAmenityCategories((prev) => new Set(prev).add(category));
  }, []);

  const handleOpenEtiquette = useCallback(() => {
    setEtiquetteOpen(true);
  }, []);

  const handleOpenGuide = useCallback(
    (slug: string) => navigate(`/guides/${slug}`),
    [navigate]
  );

  const searchResults = useSiteSearch({
    bundle,
    query: searchQuery,
    editorMode,
    onFocusCoords: handleFocusCoords,
    onSelectStop: handleSearchSelectStop,
    onSelectAmenity: handleSearchSelectAmenity,
    onEnableAmenityCategory: handleEnableAmenityCategory,
    onChangeMode: setMode,
    onSelectShapeId: setSelectedShapeId,
    onSelectIconId: setSelectedIconId,
    onActivateRadial: setRadialTarget,
    onOpenEtiquette: handleOpenEtiquette,
    onOpenGuide: handleOpenGuide
  });

  const openPaywall = useCallback((_stopId?: string) => {
    // Monetization disabled — all stops are freely available
    setPaywallOpen(false);
  }, []);

  // Placeholder callbacks wired via ref-friendly handlers below
  const navCallbacksRef = useRef<{ prev: () => void; next: () => void }>({
    prev: () => {},
    next: () => {}
  });

  const audio = useAudioEngine({
    siteName: bundle?.config.shortName,
    onPrevStop: () => navCallbacksRef.current.prev(),
    onNextStop: () => navCallbacksRef.current.next()
  });

  // Prime first free stop metadata without auto-playing
  const primedSiteRef = useRef<string | null>(null);
  useEffect(() => {
    if (!bundle) return;
    if (primedSiteRef.current === bundle.config.siteId) return;
    const first = routeStops[0] ?? bundle.stops[0];
    if (first) {
      primedSiteRef.current = bundle.config.siteId;
      void audio.loadStop(first, false);
    }
  }, [audio, bundle, routeStops]);

  const playStop = useCallback(
    (stop: Stop) => {
      setDisplayStopId(stop.id);
      if (!stop.isFree && !isUnlocked) {
        audio.stopPlayback();
        openPaywall(stop.id);
        return;
      }
      if (bundle) {
        trackEvent("stop_play", {
          siteId: bundle.config.siteId,
          stopId: stop.id,
          ref: getAffiliateRef()
        });
      }
      void audio.loadStop(stop, true);
    },
    [audio, bundle, isUnlocked, openPaywall]
  );

  const currentStopForNav = audio.state.activeStop ?? displayStop;
  const currentRouteIndex = useMemo(() => {
    if (!currentStopForNav) return -1;
    return routeStops.findIndex((s) => s.id === currentStopForNav.id);
  }, [currentStopForNav, routeStops]);

  const hasPrev = currentRouteIndex > 0;
  const hasNext =
    currentRouteIndex >= 0 && currentRouteIndex < routeStops.length - 1;

  const handlePrevStop = useCallback(() => {
    if (routeStops.length === 0) return;
    const idx = currentRouteIndex > 0 ? currentRouteIndex - 1 : 0;
    const target = routeStops[idx];
    if (!target) return;
    setSelectedAmenity(null);
    setDisplayStopId(target.id);
    playStop(target);
  }, [currentRouteIndex, playStop, routeStops]);

  const handleNextStop = useCallback(() => {
    if (routeStops.length === 0) return;
    const idx =
      currentRouteIndex >= 0 && currentRouteIndex < routeStops.length - 1
        ? currentRouteIndex + 1
        : 0;
    const target = routeStops[idx];
    if (!target) return;
    setSelectedAmenity(null);
    setDisplayStopId(target.id);
    playStop(target);
  }, [currentRouteIndex, playStop, routeStops]);

  navCallbacksRef.current = {
    prev: handlePrevStop,
    next: handleNextStop
  };

  const handleAudioPlayPause = useCallback(() => {
    const target = audio.state.activeStop ?? displayStop;
    if (!target) return;

    if (!target.isFree && !isUnlocked) {
      audio.stopPlayback();
      openPaywall(target.id);
      return;
    }

    if (audio.state.activeStop?.id !== target.id) {
      playStop(target);
      return;
    }

    if (!audio.state.isPlaying && bundle) {
      trackEvent("stop_play", {
        siteId: bundle.config.siteId,
        stopId: target.id,
        ref: getAffiliateRef()
      });
    }
    void audio.togglePlay();
  }, [audio, bundle, displayStop, isUnlocked, openPaywall, playStop]);

  const handleSelectStop = useCallback(
    (stop: Stop) => {
      setSelectedAmenity(null);
      setSelectedZoneId(null);
      setSelectedShapeId(null);
      setSelectedIconId(null);
      setDisplayStopId(stop.id);
      if (editorMode) {
        // Non-blocking: never auto-open form on tap; long-press opens radial menu
        return;
      }
      setInspectorOpen(true);
      if (!audio.state.isPlaying && (stop.isFree || isUnlocked)) {
        void audio.loadStop(stop, false);
      }
    },
    [audio, editorMode, isUnlocked]
  );

  const handleSelectAmenity = useCallback((amenity: Amenity) => {
    setSelectedAmenity(amenity);
    setInspectorOpen(true);
  }, []);

  const handleChangeMode = useCallback(
    (nextMode: WalkMode) => {
      setMode(nextMode);
      if (!bundle) return;
      const nextRoute = bundle.routes[nextMode];
      if (
        displayStopId &&
        !nextRoute.stopIds.includes(displayStopId) &&
        nextRoute.stopIds[0]
      ) {
        setDisplayStopId(nextRoute.stopIds[0]);
      }
    },
    [bundle, displayStopId]
  );

  const handleToggleAmenityCategory = useCallback(
    (category: AmenityCategory) => {
      setActiveAmenityCategories((prev) => {
        const next = new Set(prev);
        if (next.has(category)) {
          next.delete(category);
        } else {
          next.add(category);
        }
        return next;
      });
    },
    []
  );

  const handleLocateMe = useCallback(() => {
    if (!bundle) return;
    setAwayBannerDismissed(false);
    void requestCurrentPosition(bundle.config.geoBounds).then((nextGeo) => {
      setGeoState(nextGeo);
    });
  }, [bundle]);

  const handleToggleTranscript = useCallback(() => {
    const active = audio.state.activeStop ?? displayStop;
    if (!active) return;
    setSelectedAmenity(null);
    setDisplayStopId(active.id);
    setInspectorOpen((prev) => !prev);
  }, [audio.state.activeStop, displayStop]);

  const handleCopyMagicLink = useCallback(async () => {
    if (!unlockToastMagicLink) return;
    try {
      await navigator.clipboard?.writeText(unlockToastMagicLink);
      setCopiedLink(true);
    } catch {
      setCopiedLink(false);
    }
  }, [unlockToastMagicLink]);

  if (loading) {
    return (
      <main
        className="page-container"
        style={{
          minHeight: "100dvh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: "12px",
          textAlign: "center"
        }}
      >
        <TempleIcon size={36} style={{ color: "var(--color-crimson)" }} />
        <h1 style={{ fontSize: "1.35rem" }}>Loading Heritage Walk...</h1>
        <p style={{ color: "var(--color-ink-muted)" }}>
          Preparing map tiles, stops, and cultural notes.
        </p>
      </main>
    );
  }

  if (notFound || !bundle || !activeRoute) {
    return (
      <main className="page-container">
        <div className="card" style={{ maxWidth: "560px", margin: "40px auto" }}>
          <h1 style={{ fontSize: "1.5rem", marginBottom: "8px" }}>
            Heritage Walk Not Found
          </h1>
          <p
            style={{
              color: "var(--color-ink-muted)",
              marginBottom: "18px"
            }}
          >
            {loadError ??
              `We could not find an audio walk pack for "${siteId}".`}
          </p>
          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
            <Link to="/pashupati" className="btn btn-primary">
              Explore Pashupatinath Walk
            </Link>
            <Link to="/" className="btn btn-secondary">
              Back to Heritage Hub
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const inspectedStop =
    inspectorOpen && !selectedAmenity ? displayStop : null;
  const inspectedAmenity = inspectorOpen ? selectedAmenity : null;
  const showAwayBanner =
    !awayBannerDismissed &&
    (geoState.status === "away" ||
      geoState.status === "denied" ||
      geoState.status === "unsupported");

  return (
    <div className="walk-shell">
      {/* Unlock Confirmation Toast with Copyable Magic Link */}
      {unlockToastMagicLink ? (
        <div
          className="toast-banner"
          data-testid="unlock-toast"
          role="status"
          aria-live="polite"
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "10px",
              marginBottom: "6px"
            }}
          >
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                fontWeight: 700
              }}
            >
              <CheckCircleIcon size={18} style={{ color: "#7be094" }} />
              Pass Unlocked! All stops &amp; offline audio ready.
            </span>
            <button
              type="button"
              onClick={() => setUnlockToastMagicLink(null)}
              aria-label="Dismiss unlock message"
              style={{
                background: "transparent",
                border: "none",
                color: "#ffffff",
                fontWeight: 700,
                padding: "4px 8px"
              }}
            >
              Close
            </button>
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              flexWrap: "wrap",
              fontSize: "0.78rem"
            }}
          >
            <span>Save Magic Link:</span>
            <code
              data-testid="magic-link-value"
              style={{
                backgroundColor: "rgba(255,255,255,0.14)",
                padding: "3px 6px",
                borderRadius: "6px",
                wordBreak: "break-all"
              }}
            >
              {unlockToastMagicLink}
            </code>
            <button
              type="button"
              onClick={() => void handleCopyMagicLink()}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "4px",
                padding: "4px 8px",
                borderRadius: "6px",
                border: "1px solid rgba(255,255,255,0.3)",
                backgroundColor: "rgba(255,255,255,0.12)",
                color: "#ffffff",
                fontSize: "0.75rem",
                fontWeight: 600
              }}
            >
              <CopyIcon size={13} />
              <span>{copiedLink ? "Copied!" : "Copy"}</span>
            </button>
          </div>
        </div>
      ) : null}

      {/* Floating Top HUD Overlay (Map fills 100vw x 100dvh underneath) */}
      <div className="walk-hud-top">
        <SiteHeader
          bundle={bundle}
          isUnlocked={isUnlocked}
          offlineMeta={offlineMeta}
          editorMode={editorMode}
          onOfflineSaved={setOfflineMeta}
          onToggleEditorMode={handleToggleEditorMode}
          onOpenEtiquette={handleOpenEtiquette}
        />

        {/* Offline Network Banner */}
        {!isOnline ? (
          <div
            className="status-banner"
            data-testid="offline-banner"
            role="status"
            style={{
              backgroundColor: "rgba(227, 241, 243, 0.94)",
              color: "var(--color-teal-dark)",
              borderRadius: "var(--radius-sm)",
              pointerEvents: "auto"
            }}
          >
            <span
              style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}
            >
              <OfflineIcon size={15} />
              <span>Offline Mode · Cached map &amp; audio</span>
            </span>
          </div>
        ) : null}

        {/* Away Mode Banner (compact floating pill, hidden in Editor Mode) */}
        {!editorMode && showAwayBanner ? (
          <div
            className="status-banner"
            data-testid="geo-away-banner"
            role="status"
            style={{
              backgroundColor: "rgba(253, 243, 225, 0.94)",
              color: "#7a4902",
              borderRadius: "var(--radius-sm)",
              padding: "5px 10px",
              fontSize: "0.76rem",
              pointerEvents: "auto"
            }}
          >
            <span
              style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}
            >
              <WarningIcon size={14} style={{ flexShrink: 0 }} />
              <span>
                {geoState.status === "denied"
                  ? "Away Mode · GPS off"
                  : geoState.status === "unsupported"
                    ? "Away Mode · GPS unavailable"
                    : `Away Mode · Outside ${bundle.config.shortName}`}
              </span>
            </span>
            <button
              type="button"
              onClick={() => setAwayBannerDismissed(true)}
              aria-label="Dismiss Away Mode notice"
              style={{
                background: "transparent",
                border: "none",
                color: "inherit",
                fontWeight: 700,
                fontSize: "0.74rem",
                padding: "2px 6px"
              }}
            >
              Hide
            </button>
          </div>
        ) : null}

        <SiteSearchBar
          siteShortName={bundle.config.shortName}
          query={searchQuery}
          results={searchResults}
          onQueryChange={setSearchQuery}
        />
      </div>

      {/* Floating Left-Side Editor Controls (Select, Add, Undo, Save, Delete, List) */}
      <EditorToolbar
        editorMode={editorMode}
        tool={editorTool}
        activeStampIcon={activeStampIcon}
        relocatingStopId={relocatingStopId}
        hasUnsavedDraft={hasEditorDraft}
        canUndo={canUndo}
        undoCount={undoCount}
        isSaving={isSaving}
        saveNotice={saveNotice}
        itemsListOpen={itemsListOpen}
        draftShapeCount={draftShapePoints.length}
        onSelectTool={handleSelectEditorTool}
        onSelectStampIcon={setActiveStampIcon}
        onFinishLineStrip={() => createShapeFromDraft("linestrip")}
        onCloseShapeAsPolygon={(kind) => createShapeFromDraft("polygon", kind)}
        onUndoShapePoint={() =>
          setDraftShapePoints((prev) => prev.slice(0, -1))
        }
        onClearShapeDraft={() => setDraftShapePoints([])}
        onUndo={handleUndo}
        onSaveToServer={handleSaveToServer}
        onResetDefaults={handleResetEditorDefaults}
        onToggleItemsList={() => setItemsListOpen((prev) => !prev)}
      />

      {/* Full-Screen Interactive 2.5D Heritage Map */}
      <main className="walk-main">

        {/* Interactive 2.5D Heritage Map */}
        <HeritageMap
          config={bundle.config}
          stops={routeStops}
          activeRoute={activeRoute}
          allRoutes={bundle.routes}
          activeMode={mode}
          amenities={bundle.amenities}
          activeAmenityCategories={activeAmenityCategories}
          focusRequest={focusRequest}
          selectedStopId={
            editorMode
              ? editorFormMode === "stop"
                ? displayStop?.id ?? null
                : null
              : inspectedStop?.id ?? null
          }
          selectedAmenityId={inspectedAmenity?.id ?? null}
          playingStopId={
            audio.state.isPlaying ? audio.state.activeStop?.id ?? null : null
          }
          isUnlocked={isUnlocked}
          geoState={geoState}
          editorMode={editorMode}
          editorTool={editorTool}
          itemsListOpen={itemsListOpen}
          onCloseItemsList={() => setItemsListOpen(false)}
          selectedRouteNodeIndex={selectedRouteNodeIndex}
          selectedShapeId={selectedShapeId}
          selectedIconId={selectedIconId}
          radialTarget={radialTarget}
          draftShapePoints={draftShapePoints}
          draftZonePoints={draftZonePoints}
          onChangeMode={handleChangeMode}
          onToggleAmenityCategory={handleToggleAmenityCategory}
          onSelectStop={handleSelectStop}
          onSelectAmenity={handleSelectAmenity}
          onLocateMe={handleLocateMe}
          onRestrictedZoneClick={(zone) => {
            if (editorMode) {
              setSelectedZoneId(zone.id);
              setSelectedShapeId(null);
            } else {
              setEtiquetteOpen(true);
            }
          }}
          onMapClick={editorMode ? handleEditorMapClick : undefined}
          onRouteClick={editorMode ? handleRouteClick : undefined}
          onSelectRouteNode={
            editorMode ? (idx) => setSelectedRouteNodeIndex(idx) : undefined
          }
          onMoveRouteNode={editorMode ? handleMoveRouteNode : undefined}
          onInsertRouteNode={editorMode ? handleInsertRouteNode : undefined}
          onDeleteRouteNode={editorMode ? handleDeleteRouteNode : undefined}
          onMoveStop={
            editorMode
              ? (stopId, coords) => handleUpdateStop(stopId, { coords })
              : undefined
          }
          onDeleteStop={editorMode ? handleDeleteStop : undefined}
          onSelectShape={(shape) => {
            if (editorMode) {
              setSelectedShapeId(shape.id);
              setSelectedZoneId(null);
              setEditorTool("select");
            }
          }}
          onCloseDraftShape={
            editorMode ? () => createShapeFromDraft("polygon") : undefined
          }
          onMoveShapeVertex={editorMode ? handleMoveShapeVertex : undefined}
          onInsertShapeVertex={editorMode ? handleInsertShapeVertex : undefined}
          onToggleShapePolygonKind={
            editorMode ? handleToggleShapePolygonKind : undefined
          }
          onDeleteShape={editorMode ? handleDeleteShape : undefined}
          onSelectIconStamp={(icon) => {
            if (editorMode) setSelectedIconId(icon.id);
          }}
          onMoveIconStamp={
            editorMode
              ? (iconId, coords) => handleUpdateIconStamp(iconId, { coords })
              : undefined
          }
          onRotateIconStamp={editorMode ? handleRotateIconStamp : undefined}
          onDeleteIconStamp={editorMode ? handleDeleteIconStamp : undefined}
          onDeleteRestrictedZone={editorMode ? handleDeleteZone : undefined}
          onDeleteElevationPoint={
            editorMode ? handleDeleteElevationPoint : undefined
          }
          onActivateRadial={editorMode ? setRadialTarget : undefined}
          onOpenDetailsForm={editorMode ? handleOpenDetailsForm : undefined}
        />
      </main>

      {/* Editor Mode Form Sheet (ONLY opens when explicitly triggered via Radial 'Form' option) */}
      {editorMode && editorFormMode ? (
        <EditorPanel
          tool={editorTool}
          formMode={editorFormMode}
          selectedStop={displayStop}
          selectedZone={
            bundle.config.restrictedZones.find((z) => z.id === selectedZoneId) ??
            null
          }
          selectedShape={
            (bundle.config.shapes ?? []).find((s) => s.id === selectedShapeId) ??
            null
          }
          selectedIcon={
            (bundle.config.mapIcons ?? []).find((i) => i.id === selectedIconId) ??
            null
          }
          allStops={bundle.stops}
          activeRoute={activeRoute}
          routeNodes={activeRouteNodes}
          selectedRouteNodeIndex={selectedRouteNodeIndex}
          restrictedZones={bundle.config.restrictedZones}
          shapes={bundle.config.shapes ?? []}
          draftShapePoints={draftShapePoints}
          draftZonePoints={draftZonePoints}
          relocatingStopId={relocatingStopId}
          onUpdateStop={handleUpdateStop}
          onDeleteStop={handleDeleteStop}
          onToggleRelocateStop={(id) =>
            setRelocatingStopId((prev) => (prev === id ? null : id))
          }
          onToggleStopMode={handleToggleStopMode}
          onUpdateRoute={handleUpdateRoute}
          onSelectRouteNode={(idx) => setSelectedRouteNodeIndex(idx)}
          onUpdateRouteNode={handleUpdateRouteNode}
          onMoveRouteNodeOrder={handleMoveRouteNodeOrder}
          onDeleteRouteNode={handleDeleteRouteNode}
          onUndoRoutePoint={handleUndoRoutePoint}
          onReverseRoute={handleReverseRoute}
          onSyncRouteFromStops={handleSyncRouteFromStops}
          onClearRoute={handleClearRoute}
          onUndoZonePoint={() =>
            setDraftZonePoints((prev) => prev.slice(0, -1))
          }
          onQuickBoxZone={handleQuickBoxZone}
          onFinishZone={handleFinishZone}
          onClearZoneDraft={() => setDraftZonePoints([])}
          onSelectZone={(zone) => setSelectedZoneId(zone?.id ?? null)}
          onUpdateZone={handleUpdateZone}
          onDeleteZone={handleDeleteZone}
          onUndoShapePoint={() =>
            setDraftShapePoints((prev) => prev.slice(0, -1))
          }
          onClearShapeDraft={() => setDraftShapePoints([])}
          onFinishLineStrip={() => createShapeFromDraft("linestrip")}
          onCloseShapeAsPolygon={() => createShapeFromDraft("polygon")}
          onSelectShape={(shape) => setSelectedShapeId(shape?.id ?? null)}
          onUpdateShape={handleUpdateShape}
          onDeleteShape={handleDeleteShape}
          onUpdateIconStamp={handleUpdateIconStamp}
          onDeleteIconStamp={handleDeleteIconStamp}
          onSaveAndClose={handleSaveAndCloseForm}
          onClosePanel={handleCloseForm}
        />
      ) : null}

      {/* Stop / Amenity Inspector Bottom Sheet */}
      {!editorMode ? (
        <StopInspector
          stop={inspectedStop}
          amenity={inspectedAmenity}
          isUnlocked={isUnlocked}
          isPlayingCurrent={Boolean(
            audio.state.isPlaying &&
              inspectedStop &&
              audio.state.activeStop?.id === inspectedStop.id
          )}
          passPriceUsd={bundle.config.passPriceUsd}
          geoState={geoState}
          onPlayStop={playStop}
          onPauseAudio={audio.pause}
          onOpenPaywall={() => openPaywall(inspectedStop?.id)}
          onClose={() => {
            setInspectorOpen(false);
            setSelectedAmenity(null);
          }}
        />
      ) : null}

      {/* Persistent Eyes-Up Audio Player Bar (hidden in Editor Mode for 100% full-screen canvas) */}
      {!editorMode ? (
        <AudioPlayerBar
          audioState={audio.state}
          displayStop={displayStop}
          isUnlocked={isUnlocked}
          hasPrev={hasPrev}
          hasNext={hasNext}
          isTranscriptOpen={Boolean(inspectorOpen && !selectedAmenity)}
          onPlayPause={handleAudioPlayPause}
          onSeekTo={audio.seekTo}
          onSeekBy={audio.seekBy}
          onPrev={handlePrevStop}
          onNext={handleNextStop}
          onToggleTranscript={handleToggleTranscript}
        />
      ) : null}

      {/* Etiquette & Aarati Modal */}
      <EtiquetteModal
        isOpen={etiquetteOpen}
        config={bundle.config}
        onClose={() => setEtiquetteOpen(false)}
      />

      {/* Studio Admin & New Site Creator Modal */}
      <StudioAdminModal
        isOpen={studioModalOpen}
        currentSiteId={bundle.config.siteId}
        capability={editorCapability}
        onCapabilityChange={(cap) => {
          setEditorCapability(cap);
          if (cap && canEditSite(cap, bundle.config.siteId)) {
            setEditorMode(true);
          }
        }}
        onSiteCreated={(newSiteId) => {
          navigate(`/${newSiteId}`);
          setEditorMode(true);
        }}
        onClose={() => setStudioModalOpen(false)}
      />

      {/* Freemium Paywall Modal */}
      <PaywallModal
        isOpen={paywallOpen}
        config={bundle.config}
        totalStops={bundle.stops.length}
        onUnlocked={(magicLink) => {
          setIsUnlocked(true);
          setUnlockToastMagicLink(magicLink);
          setCopiedLink(false);
        }}
        onClose={() => setPaywallOpen(false)}
      />
    </div>
  );
}
