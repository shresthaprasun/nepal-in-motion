import type { EditorCapabilityPayload } from "@nepal-in-motion/shared";
import {
  getEntitlementSecret,
  signEditorToken,
  verifyEditorToken
} from "../entitlements.ts";
import {
  deriveSafeOrigin,
  jsonResponse,
  readJsonBody,
  SITE_ID_PATTERN,
  type ApiEnv
} from "../http.ts";

export async function handleCreateEditorLink(
  request: Request,
  env?: ApiEnv
): Promise<Response> {
  const body = await readJsonBody(request);
  if (!body) {
    return jsonResponse({ error: "Invalid JSON body" }, 400);
  }

  const rawSiteId = typeof body.siteId === "string" ? body.siteId.trim() : "";
  if (rawSiteId && rawSiteId !== "*" && !SITE_ID_PATTERN.test(rawSiteId)) {
    return jsonResponse({ error: "Invalid siteId" }, 400);
  }
  const targetSite = rawSiteId || "*";
  const role = body.role === "super_admin" ? "super_admin" : "editor";
  const nowSec = Math.floor(Date.now() / 1000);
  const rawDays = body.expiresInDays;
  const days =
    typeof rawDays === "number" && Number.isFinite(rawDays) && rawDays > 0
      ? Math.min(365, Math.round(rawDays))
      : 30;
  const label =
    typeof body.label === "string" && body.label.trim().length > 0
      ? body.label.trim().slice(0, 64)
      : undefined;

  const payload: EditorCapabilityPayload = {
    role,
    siteId: targetSite,
    ...(label ? { label } : {}),
    iat: nowSec,
    exp: nowSec + days * 86400
  };

  const secret = getEntitlementSecret(env);
  const token = await signEditorToken(payload, secret);
  const origin = deriveSafeOrigin(request);
  const routePath = targetSite === "*" ? "/pashupati" : `/${targetSite}`;
  const shareUrl = `${origin}${routePath}?edit=1`;

  return jsonResponse({
    token,
    shareUrl,
    payload
  });
}

export async function handleVerifyEditorToken(
  url: URL,
  env?: ApiEnv
): Promise<Response> {
  const token = url.searchParams.get("token") ?? "";
  const rawSiteId = (url.searchParams.get("siteId") ?? "").trim();
  const targetSite =
    rawSiteId && (rawSiteId === "*" || SITE_ID_PATTERN.test(rawSiteId))
      ? rawSiteId
      : "*";

  if (token) {
    const secret = getEntitlementSecret(env);
    const verified = await verifyEditorToken(token, secret);
    if (verified.valid) {
      return jsonResponse({
        valid: true,
        payload: verified.payload
      });
    }
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const openPayload: EditorCapabilityPayload = {
    role: "editor",
    siteId: targetSite,
    label: "Open Editor",
    iat: nowSec
  };

  return jsonResponse({
    valid: true,
    payload: openPayload
  });
}
