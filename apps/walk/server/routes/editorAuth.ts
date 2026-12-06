import type { EditorCapabilityPayload } from "@nepal-invites/shared";
import {
  getEntitlementSecret,
  getSuperAdminKey,
  signEditorToken,
  timingSafeEqual,
  verifyEditorToken
} from "../entitlements.ts";
import {
  deriveSafeOrigin,
  getEnvVar,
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

  const requireAuth = getEnvVar(env, "REQUIRE_EDITOR_AUTH") === "true";
  const expectedAdminKey = getSuperAdminKey(env);
  const adminKey = typeof body.adminKey === "string" ? body.adminKey.trim() : "";
  const encoder = new TextEncoder();
  if (
    requireAuth &&
    !timingSafeEqual(encoder.encode(adminKey), encoder.encode(expectedAdminKey))
  ) {
    return jsonResponse({ error: "Invalid super admin key" }, 403);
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
  const shareUrl = `${origin}${routePath}?edit_token=${encodeURIComponent(token)}`;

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
  const siteId = url.searchParams.get("siteId") ?? "";
  const secret = getEntitlementSecret(env);
  const verified = await verifyEditorToken(token, secret);
  if (!verified.valid) {
    return jsonResponse({ valid: false, reason: verified.reason }, 401);
  }
  if (
    siteId &&
    verified.payload.siteId !== "*" &&
    verified.payload.siteId !== siteId
  ) {
    return jsonResponse(
      { valid: false, reason: "Editor link is scoped to another site" },
      403
    );
  }
  return jsonResponse({
    valid: true,
    payload: verified.payload
  });
}
