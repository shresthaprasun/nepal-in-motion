import {
  getEnvVar,
  jsonResponse,
  readJsonBody,
  SITE_ID_PATTERN,
  type ApiEnv
} from "../http.ts";
import { getEntitlementSecret, verifyEditorToken } from "../entitlements.ts";

interface SavedSiteRecord {
  siteId: string;
  savedAt: string;
  config: unknown;
  stops: unknown;
  routes: unknown;
  amenities: unknown;
}

const savedSitesMemory = new Map<string, SavedSiteRecord>();

async function persistSiteToDisk(record: SavedSiteRecord): Promise<boolean> {
  if (typeof process === "undefined" || !process.versions?.node) {
    return false;
  }

  try {
    const fs = await import("node:fs/promises");
    const path = await import("node:path");
    const cwd = process.cwd();

    const candidateRoots = [
      path.join(cwd, "public", "sites", record.siteId),
      path.join(cwd, "apps", "walk", "public", "sites", record.siteId)
    ];

    let targetDir: string | null = null;
    for (const dir of candidateRoots) {
      try {
        await fs.access(dir);
        targetDir = dir;
        break;
      } catch {
        // Try next candidate
      }
    }

    if (!targetDir) {
      return false;
    }

    const writePack = async (dir: string) => {
      await fs.writeFile(
        path.join(dir, "site.config.json"),
        JSON.stringify(record.config, null, 2) + "\n",
        "utf8"
      );
      await fs.writeFile(
        path.join(dir, "stops.json"),
        JSON.stringify(
          { siteId: record.siteId, stops: record.stops },
          null,
          2
        ) + "\n",
        "utf8"
      );
      await fs.writeFile(
        path.join(dir, "routes.json"),
        JSON.stringify(
          { siteId: record.siteId, routes: record.routes },
          null,
          2
        ) + "\n",
        "utf8"
      );
      await fs.writeFile(
        path.join(dir, "amenities.json"),
        JSON.stringify(
          { siteId: record.siteId, amenities: record.amenities },
          null,
          2
        ) + "\n",
        "utf8"
      );
    };

    await writePack(targetDir);

    // Also update dist/sites/<siteId> if running under vite preview
    const distDir = targetDir.replace(
      `${path.sep}public${path.sep}sites${path.sep}`,
      `${path.sep}dist${path.sep}sites${path.sep}`
    );
    if (distDir !== targetDir) {
      try {
        await fs.access(distDir);
        await writePack(distDir);
      } catch {
        // dist directory may not exist during dev
      }
    }

    return true;
  } catch {
    return false;
  }
}

export async function handleSaveSite(
  request: Request,
  env?: ApiEnv
): Promise<Response> {
  const body = await readJsonBody(request);
  if (!body) {
    return jsonResponse({ error: "Invalid JSON payload" }, 400);
  }

  const rawSiteId = typeof body.siteId === "string" ? body.siteId.trim() : "";
  if (!rawSiteId || !SITE_ID_PATTERN.test(rawSiteId)) {
    return jsonResponse({ error: "Invalid or missing siteId" }, 400);
  }

  // Enforce editor token or admin key in production when configured
  const adminKey = getEnvVar(env, "EDITOR_ADMIN_KEY");
  const isProd =
    (getEnvVar(env, "NODE_ENV") ?? "").toLowerCase() === "production";
  if (isProd && adminKey) {
    const providedAdminKey = request.headers.get("x-admin-key")?.trim();
    const providedToken = request.headers.get("x-editor-token")?.trim();
    const tokenResult = providedToken
      ? await verifyEditorToken(providedToken, getEntitlementSecret(env))
      : null;
    const tokenOk = Boolean(
      tokenResult?.valid &&
        (tokenResult.payload.siteId === "*" ||
          tokenResult.payload.siteId === rawSiteId)
    );
    if (providedAdminKey !== adminKey && !tokenOk) {
      return jsonResponse({ error: "Unauthorized site save" }, 401);
    }
  }

  if (
    !body.config ||
    typeof body.config !== "object" ||
    !Array.isArray(body.stops) ||
    !body.routes ||
    typeof body.routes !== "object" ||
    !Array.isArray(body.amenities)
  ) {
    return jsonResponse(
      { error: "Payload must include config, stops, routes, and amenities" },
      400
    );
  }

  const record: SavedSiteRecord = {
    siteId: rawSiteId,
    savedAt: new Date().toISOString(),
    config: body.config,
    stops: body.stops,
    routes: body.routes,
    amenities: body.amenities
  };

  savedSitesMemory.set(rawSiteId, record);
  const wroteDisk = await persistSiteToDisk(record);

  return jsonResponse({
    ok: true,
    siteId: rawSiteId,
    savedAt: record.savedAt,
    storage: wroteDisk ? "disk" : "memory"
  });
}
