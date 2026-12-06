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
  cap: StoredEditorCapability | null,
  siteId: string
): boolean {
  if (!cap) return false;
  return (
    cap.payload.role === "super_admin" ||
    cap.payload.siteId === "*" ||
    cap.payload.siteId === siteId
  );
}

export async function mintEditorLink(options: {
  adminKey: string;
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
 * Resolves passwordless editor capability from URL (`?edit_token=` or `?admin_key=`)
 * or `localStorage`, and strips sensitive query params from the URL bar.
 */
export async function resolveEditorCapability(
  siteId: string,
  search: string
): Promise<{
  capability: StoredEditorCapability | null;
  justActivatedFromLink: boolean;
}> {
  const params = new URLSearchParams(search);
  const urlToken = params.get("edit_token");
  const urlAdminKey = params.get("admin_key");

  if (urlAdminKey) {
    try {
      const minted = await mintEditorLink({
        adminKey: urlAdminKey,
        siteId: "*",
        role: "super_admin",
        label: "Super Admin"
      });
      const cap: StoredEditorCapability = {
        token: minted.token,
        payload: minted.payload,
        adminKey: urlAdminKey
      };
      saveStoredEditorCapability(cap);
      stripQueryParams(["admin_key"]);
      return { capability: cap, justActivatedFromLink: true };
    } catch {
      // Invalid admin key — ignore
    }
  }

  if (urlToken) {
    try {
      const payload = await verifyEditorLinkToken(urlToken, siteId);
      if (payload) {
        const cap: StoredEditorCapability = { token: urlToken, payload };
        saveStoredEditorCapability(cap);
        stripQueryParams(["edit_token"]);
        return { capability: cap, justActivatedFromLink: true };
      }
    } catch {
      // Invalid token — fall through
    }
  }

  const stored = getStoredEditorCapability();
  return { capability: stored, justActivatedFromLink: false };
}
