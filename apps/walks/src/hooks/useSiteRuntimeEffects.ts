import { type Dispatch, type SetStateAction, useEffect, useRef } from "react";
import { trackEvent } from "../lib/analytics";
import {
  canEditSite,
  resolveEditorCapability,
  type StoredEditorCapability
} from "../lib/editorAuth";
import {
  getAffiliateRef,
  processUrlEntitlement
} from "../lib/entitlementClient";
import { type GeoState, watchSitePosition } from "../lib/geolocation";
import {
  cacheRemainingUnlockedAudio,
  isOfflineSaved,
  type OfflineSiteMetadata
} from "../lib/offlineCache";
import type { SiteBundle } from "../lib/siteLoader";

export interface UseSiteRuntimeEffectsParams {
  siteId: string;
  searchString: string;
  bundle: SiteBundle | null;
  isUnlocked: boolean;
  setIsOnline: Dispatch<SetStateAction<boolean>>;
  setIsUnlocked: Dispatch<SetStateAction<boolean>>;
  setUnlockToastMagicLink: Dispatch<SetStateAction<string | null>>;
  setCopiedLink: Dispatch<SetStateAction<boolean>>;
  setEditorMode: Dispatch<SetStateAction<boolean>>;
  setEditorCapability: Dispatch<SetStateAction<StoredEditorCapability | null>>;
  setOfflineMeta: Dispatch<SetStateAction<OfflineSiteMetadata | null>>;
  setGeoState: Dispatch<SetStateAction<GeoState>>;
}

/**
 * Manages browser/runtime side effects for a heritage walk session:
 * network connectivity, URL entitlement verification, editor capability links,
 * background offline audio caching, and geolocation tracking.
 */
export function useSiteRuntimeEffects({
  siteId,
  searchString,
  bundle,
  isUnlocked,
  setIsOnline,
  setIsUnlocked,
  setUnlockToastMagicLink,
  setCopiedLink,
  setEditorMode,
  setEditorCapability,
  setOfflineMeta,
  setGeoState
}: UseSiteRuntimeEffectsParams): void {
  const unlockedTokenRef = useRef<string | null>(null);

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
  }, [setIsOnline]);

  // Process URL ?session_id= / ?token= / stored entitlement
  useEffect(() => {
    let cancelled = false;
    processUrlEntitlement(siteId, searchString).then((res) => {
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
  }, [
    siteId,
    searchString,
    setIsUnlocked,
    setUnlockToastMagicLink,
    setCopiedLink
  ]);

  // Process passwordless editor capability (?edit=1 / ?edit_token= / ?admin_key= / stored)
  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams(searchString);
    if (params.get("edit") === "1") {
      setEditorMode(true);
    }
    resolveEditorCapability(siteId, searchString).then((res) => {
      if (cancelled) return;
      setEditorCapability(res.capability);
      if (res.justActivatedFromLink && canEditSite(res.capability, siteId)) {
        setEditorMode(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [siteId, searchString, setEditorCapability, setEditorMode]);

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
  }, [bundle, isUnlocked, setOfflineMeta]);

  // Geolocation watcher
  useEffect(() => {
    if (!bundle) return;
    return watchSitePosition(bundle.config.geoBounds, (nextGeo) => {
      setGeoState(nextGeo);
    });
  }, [bundle, setGeoState]);
}
