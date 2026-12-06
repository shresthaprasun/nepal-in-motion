import { REF_PATTERN, type EntitlementPayload } from "@nepal-invites/shared";
import {
  readStorageJson,
  readStorageString,
  writeStorageJson,
  writeStorageString
} from "./storage.js";
import { stripQueryParams } from "./urlUtils.js";

const AFFILIATE_REF_KEY = "nepal_walk_affiliate_ref";
const ENTITLEMENT_KEY_PREFIX = "nepal_walk_entitlement:";

export interface StoredEntitlement {
  token: string;
  payload: EntitlementPayload;
  verifiedAt: number;
}

export interface ProcessEntitlementResult {
  unlocked: boolean;
  justUnlocked: boolean;
  token?: string;
  payload?: EntitlementPayload;
  magicLink?: string;
  error?: string;
}

export function captureAffiliateRef(search?: string): string | null {
  if (typeof window === "undefined") return null;
  const query = search ?? window.location.search;
  const params = new URLSearchParams(query);
  const ref = params.get("ref")?.trim();
  if (ref && REF_PATTERN.test(ref)) {
    writeStorageString(AFFILIATE_REF_KEY, ref);
    return ref;
  }
  return getAffiliateRef();
}

export function getAffiliateRef(): string | null {
  const stored = readStorageString(AFFILIATE_REF_KEY);
  return stored && REF_PATTERN.test(stored) ? stored : null;
}

export function getMagicLink(siteId: string, token: string): string {
  const relative = `/${siteId}?token=${encodeURIComponent(token)}`;
  if (typeof window === "undefined") return relative;
  return `${window.location.origin}${relative}`;
}

function saveVerifiedEntitlement(
  siteId: string,
  token: string,
  payload: EntitlementPayload
): void {
  const storageSiteId =
    payload.passType === "valley" ? "valley" : payload.siteId || siteId;
  const record: StoredEntitlement = {
    token,
    payload,
    verifiedAt: Date.now()
  };
  writeStorageJson(`${ENTITLEMENT_KEY_PREFIX}${storageSiteId}`, record);
  if (storageSiteId !== siteId) {
    writeStorageJson(`${ENTITLEMENT_KEY_PREFIX}${siteId}`, record);
  }
}

function readEntitlementRecord(storageKey: string): StoredEntitlement | null {
  const parsed = readStorageJson<StoredEntitlement>(storageKey);
  if (
    parsed &&
    typeof parsed.token === "string" &&
    parsed.payload &&
    typeof parsed.payload.siteId === "string" &&
    typeof parsed.payload.passType === "string"
  ) {
    return parsed;
  }
  return null;
}

export function getStoredEntitlement(siteId: string): StoredEntitlement | null {
  if (typeof window === "undefined") return null;
  const direct = readEntitlementRecord(`${ENTITLEMENT_KEY_PREFIX}${siteId}`);
  if (
    direct &&
    (direct.payload.siteId === siteId || direct.payload.passType === "valley")
  ) {
    return direct;
  }
  const valley = readEntitlementRecord(`${ENTITLEMENT_KEY_PREFIX}valley`);
  if (valley && valley.payload.passType === "valley") {
    return valley;
  }
  return null;
}

export async function startCheckout(params: {
  siteId: string;
  email?: string;
  ref?: string;
}): Promise<{
  mode: "stripe" | "sandbox";
  sessionId: string;
  checkoutUrl: string;
}> {
  const affiliateRef = params.ref ?? getAffiliateRef() ?? undefined;
  const res = await fetch("/api/checkout", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      siteId: params.siteId,
      ...(params.email ? { email: params.email } : {}),
      ...(affiliateRef ? { ref: affiliateRef } : {})
    })
  });

  if (!res.ok) {
    const errBody = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(errBody.error ?? `Checkout failed (HTTP ${res.status})`);
  }

  return (await res.json()) as {
    mode: "stripe" | "sandbox";
    sessionId: string;
    checkoutUrl: string;
  };
}

function extractTokenInput(rawInput: string): string {
  const trimmed = rawInput.trim();
  if (!trimmed) return "";
  if (trimmed.includes("token=")) {
    try {
      const parsed = trimmed.startsWith("http")
        ? new URL(trimmed)
        : new URL(trimmed, "https://walk.local");
      return parsed.searchParams.get("token")?.trim() ?? trimmed;
    } catch {
      return trimmed;
    }
  }
  return trimmed;
}

export async function verifyManualToken(
  rawInput: string,
  siteId: string
): Promise<
  | { valid: true; token: string; payload: EntitlementPayload; magicLink: string }
  | { valid: false; reason: string }
> {
  const token = extractTokenInput(rawInput);
  if (!token) {
    return { valid: false, reason: "Please enter a valid pass token or magic link." };
  }

  const res = await fetch("/api/verify-token", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token, siteId })
  });

  const body = (await res.json().catch(() => ({}))) as {
    valid?: boolean;
    payload?: EntitlementPayload;
    reason?: string;
  };

  if (!res.ok || !body.valid || !body.payload) {
    return {
      valid: false,
      reason: body.reason ?? "Invalid or expired pass token."
    };
  }

  saveVerifiedEntitlement(siteId, token, body.payload);
  return {
    valid: true,
    token,
    payload: body.payload,
    magicLink: getMagicLink(siteId, token)
  };
}

export async function processUrlEntitlement(
  siteId: string,
  search?: string
): Promise<ProcessEntitlementResult> {
  if (typeof window === "undefined") {
    return { unlocked: false, justUnlocked: false };
  }

  const params = new URLSearchParams(search ?? window.location.search);
  const sessionId = params.get("session_id")?.trim();
  const urlToken = params.get("token")?.trim();

  if (sessionId) {
    try {
      const res = await fetch("/api/verify-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId })
      });
      const body = (await res.json().catch(() => ({}))) as {
        valid?: boolean;
        token?: string;
        payload?: EntitlementPayload;
        error?: string;
      };
      stripQueryParams(["session_id", "sandbox"]);
      if (res.ok && body.valid && body.token && body.payload) {
        saveVerifiedEntitlement(siteId, body.token, body.payload);
        return {
          unlocked: true,
          justUnlocked: true,
          token: body.token,
          payload: body.payload,
          magicLink: getMagicLink(siteId, body.token)
        };
      }
      const existing = getStoredEntitlement(siteId);
      return {
        unlocked: Boolean(existing),
        justUnlocked: false,
        token: existing?.token,
        payload: existing?.payload,
        magicLink: existing ? getMagicLink(siteId, existing.token) : undefined,
        error: body.error ?? "Unable to verify checkout session."
      };
    } catch {
      const existing = getStoredEntitlement(siteId);
      return {
        unlocked: Boolean(existing),
        justUnlocked: false,
        token: existing?.token,
        payload: existing?.payload,
        magicLink: existing ? getMagicLink(siteId, existing.token) : undefined,
        error: "Network error verifying checkout session."
      };
    }
  }

  if (urlToken) {
    try {
      const verified = await verifyManualToken(urlToken, siteId);
      stripQueryParams(["token"]);
      if (verified.valid) {
        return {
          unlocked: true,
          justUnlocked: true,
          token: verified.token,
          payload: verified.payload,
          magicLink: verified.magicLink
        };
      }
      const existing = getStoredEntitlement(siteId);
      return {
        unlocked: Boolean(existing),
        justUnlocked: false,
        token: existing?.token,
        payload: existing?.payload,
        magicLink: existing ? getMagicLink(siteId, existing.token) : undefined,
        error: verified.reason
      };
    } catch {
      const existing = getStoredEntitlement(siteId);
      return {
        unlocked: Boolean(existing),
        justUnlocked: false,
        token: existing?.token,
        payload: existing?.payload,
        magicLink: existing ? getMagicLink(siteId, existing.token) : undefined,
        error: "Unable to verify pass link while offline."
      };
    }
  }

  const stored = getStoredEntitlement(siteId);
  if (stored) {
    return {
      unlocked: true,
      justUnlocked: false,
      token: stored.token,
      payload: stored.payload,
      magicLink: getMagicLink(siteId, stored.token)
    };
  }

  return { unlocked: false, justUnlocked: false };
}
