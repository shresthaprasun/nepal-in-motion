import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type MutableRefObject,
  type SetStateAction
} from "react";
import { clearEditorDraft, saveEditorDraft } from "../lib/editorStorage";
import type { SiteBundle } from "../lib/siteLoader";

export interface UseEditorHistoryOptions {
  bundle: SiteBundle | null;
  setBundle: Dispatch<SetStateAction<SiteBundle | null>>;
  baseBundleRef: MutableRefObject<SiteBundle | null>;
  onResetSelection: () => void;
}

export function useEditorHistory({
  bundle,
  setBundle,
  baseBundleRef,
  onResetSelection
}: UseEditorHistoryOptions) {
  const [hasEditorDraft, setHasEditorDraft] = useState(false);
  const [draftPersistSeq, setDraftPersistSeq] = useState(0);
  const [undoStack, setUndoStack] = useState<SiteBundle[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  const bundleRef = useRef<SiteBundle | null>(bundle);
  const lastUndoMetaRef = useRef<{ key: string | null; ts: number }>({
    key: null,
    ts: 0
  });

  useEffect(() => {
    bundleRef.current = bundle;
  }, [bundle]);

  useEffect(() => {
    if (!saveNotice) return;
    const timer = window.setTimeout(() => setSaveNotice(null), 3200);
    return () => window.clearTimeout(timer);
  }, [saveNotice]);

  useEffect(() => {
    if (draftPersistSeq === 0 || !bundle) return;
    saveEditorDraft(bundle);
    setHasEditorDraft(true);
  }, [bundle, draftPersistSeq]);

  const mutateBundle = useCallback(
    (
      updater: (prev: SiteBundle) => SiteBundle,
      options?: { coalesceKey?: string }
    ) => {
      const snapshot = bundleRef.current;
      const now = Date.now();
      const key = options?.coalesceKey ?? null;
      const shouldCoalesce =
        key !== null &&
        lastUndoMetaRef.current.key === key &&
        now - lastUndoMetaRef.current.ts < 450;

      if (snapshot && !shouldCoalesce) {
        setUndoStack((stack) => [...stack.slice(-49), snapshot]);
      }
      lastUndoMetaRef.current = { key, ts: now };

      setBundle((prev) => (prev ? updater(prev) : prev));
      setDraftPersistSeq((seq) => seq + 1);
    },
    [setBundle]
  );

  const popUndoSnapshot = useCallback(() => {
    if (undoStack.length === 0) return false;
    const previous = undoStack[undoStack.length - 1];
    const nextStack = undoStack.slice(0, -1);
    lastUndoMetaRef.current = { key: null, ts: 0 };
    setUndoStack(nextStack);
    setBundle(previous);
    onResetSelection();

    if (nextStack.length === 0 && previous === baseBundleRef.current) {
      clearEditorDraft(previous.config.siteId);
      setHasEditorDraft(false);
    } else {
      saveEditorDraft(previous);
      setHasEditorDraft(true);
    }
    return true;
  }, [baseBundleRef, onResetSelection, setBundle, undoStack]);

  const handleSaveToServer = useCallback(async () => {
    const current = bundleRef.current;
    if (!current || isSaving) return;
    setIsSaving(true);
    try {
      const response = await fetch("/api/site-save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          siteId: current.config.siteId,
          config: current.config,
          stops: current.stops,
          routes: current.routes,
          amenities: current.amenities
        })
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      baseBundleRef.current = current;
      clearEditorDraft(current.config.siteId);
      setUndoStack([]);
      lastUndoMetaRef.current = { key: null, ts: 0 };
      setHasEditorDraft(false);
      setSaveNotice("Saved to server");
    } catch {
      setSaveNotice("Failed to save to server");
    } finally {
      setIsSaving(false);
    }
  }, [baseBundleRef, isSaving]);

  const handleResetEditorDefaults = useCallback(() => {
    if (!baseBundleRef.current) return;
    clearEditorDraft(baseBundleRef.current.config.siteId);
    setBundle(baseBundleRef.current);
    setUndoStack([]);
    lastUndoMetaRef.current = { key: null, ts: 0 };
    setHasEditorDraft(false);
    onResetSelection();
    setSaveNotice("All unsaved changes cleared");
  }, [baseBundleRef, onResetSelection, setBundle]);

  return {
    hasEditorDraft,
    setHasEditorDraft,
    undoCount: undoStack.length,
    isSaving,
    saveNotice,
    mutateBundle,
    popUndoSnapshot,
    handleSaveToServer,
    handleResetEditorDefaults
  };
}
