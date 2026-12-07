import type { EditorCapabilityPayload } from "@nepal-invites/shared";
import {
  readStorageJson,
  removeStorageKey,
  writeStorageJson
} from "./storage.js";
import { stripQueryParams } from "./urlUtils.js";

const EDITOR_CAP_STORAGE_KEY = "nepal_walk_editor_capability_v1";
export const DEV_SUPER_ADMIN_KEY = "nepal-walk-super-admin-2026";

export interface StoredEditorCapability {
  token: string;
  payload: EditorCapabilityPayload;
  adminKey?: string;
}

export function getStoredEditorCapability(): StoredEditorCapability | null {
  const parsed = readStorageJson<StoredEditorCapability>(EDITOR_CAP_STORAGE_KEY);
  if (parsed && parsed.token && parsed.payload) {
    if (
      typeof parsed.payload.exp === "number" &&
      Math.floor(Date.now() / 1000) > parsed.payload.exp
    ) {
      return null;
    }
    return parsed;
  }
  return null;
}

export function saveStoredEditorCapability(cap: StoredEditorCapability): void {
  writeStorageJson(EDITOR_CAP_STORAGE_KEY, cap);
}

export function clearStoredEditorCapability(): void {
  removeStorageKey(EDITOR_CAP_STORAGE_KEY);
}

export function canEditSite(
  _cap?: StoredEditorCapability | null,
  _siteId?: string
): boolean {
  return true;
}

export function buildOpenEditUrl(siteId: string, origin?: string): string {
  const resolvedOrigin =
    origin ??
    (typeof window !== "undefined" ? window.location.origin : "");
  const routePath = !siteId || siteId === "*" ? "/pashupati" : `/${siteId}`;
  return `${resolvedOrigin}${routePath}?edit=1`;
}

export async function mintEditorLink(options: {
  adminKey?: string;
  siteId: string;
  role?: "super_admin" | "editor";
  label?: string;
  expiresInDays?: number;
}): Promise<{
  token: string;
  shareUrl: string;
  payload: EditorCapabilityPayload;
}> {
  const res = await fetch("/api/editor-link", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(options)
  });
  const data = (await res.json()) as {
    token?: string;
    shareUrl?: string;
    payload?: EditorCapabilityPayload;
    error?: string;
  };
  if (!res.ok || !data.token || !data.shareUrl || !data.payload) {
    throw new Error(data.error ?? "Failed to generate shareable edit link");
  }
  return {
    token: data.token,
    shareUrl: data.shareUrl,
    payload: data.payload
  };
}

export async function verifyEditorLinkToken(
  token: string,
  siteId?: string
): Promise<EditorCapabilityPayload | null> {
  const params = new URLSearchParams({ token });
  if (siteId) params.set("siteId", siteId);
  const res = await fetch(`/api/verify-editor-token?${params.toString()}`);
  if (!res.ok) return null;
  const data = (await res.json()) as {
    valid?: boolean;
    payload?: EditorCapabilityPayload;
  };
  return data.valid && data.payload ? data.payload : null;
}

/**
 * Resolves open editor activation from URL (`?edit=1`, `?edit_token=`, or `?admin_key=`)
 * or `localStorage`. Editing is open to everyone without authorization.
 */
export async function resolveEditorCapability(
  siteId: string,
  search: string
): Promise<{
  capability: StoredEditorCapability | null;
  justActivatedFromLink: boolean;
}> {
  const params = new URLSearchParams(search);
  const urlEdit = params.get("edit") === "1";
  const urlToken = params.get("edit_token");
  const urlAdminKey = params.get("admin_key");

  if (urlAdminKey) {
    stripQueryParams(["admin_key"]);
  }
  if (urlToken) {
    stripQueryParams(["edit_token"]);
  }

  const stored = getStoredEditorCapability();
  if (urlEdit || urlToken || urlAdminKey) {
    return {
      capability: stored ?? {
        token: urlToken ?? "",
        payload: {
          role: "editor",
          siteId: siteId || "*",
          label: "Open Editor",
          iat: Math.floor(Date.now() / 1000)
        }
      },
      justActivatedFromLink: true
    };
  }

  return { capability: stored, justActivatedFromLink: false };
}
