import {
  canAssignWalksRole,
  createGlobalStore,
  isValidWalksUserRole,
  isWalksAdmin,
  type WalksUserRole
} from "@nepal-in-motion/shared";
import {
  type ApiEnv,
  getEnvVar,
  jsonResponse,
  readJsonBody
} from "../http.ts";

export interface WalksUserRoleRecord {
  id: string;
  email: string;
  fullName: string;
  walksRole: WalksUserRole;
  walksEditorSites: string[];
}

const SEED_ROLE_USERS: WalksUserRoleRecord[] = [
  {
    id: "usr-admin-01",
    email: "admin@nepalinmotion.com",
    fullName: "Heritage Studio Admin",
    walksRole: "admin",
    walksEditorSites: ["*"]
  },
  {
    id: "usr-editor-01",
    email: "editor@nepalinmotion.com",
    fullName: "Pashupati Map Editor",
    walksRole: "editor",
    walksEditorSites: ["pashupati"]
  },
  {
    id: "usr-visitor-01",
    email: "visitor@nepalinmotion.com",
    fullName: "Community Explorer",
    walksRole: "visitor",
    walksEditorSites: []
  }
];

const getRoleStore = createGlobalStore<WalksUserRoleRecord[]>(
  "__nepal_walks_roles_store__",
  () => SEED_ROLE_USERS.map((u) => ({ ...u, walksEditorSites: [...u.walksEditorSites] }))
);

export function resetWalksRolesForTests(): void {
  const store = getRoleStore();
  store.length = 0;
  for (const u of SEED_ROLE_USERS) {
    store.push({ ...u, walksEditorSites: [...u.walksEditorSites] });
  }
}

function getSupabaseAdminConfig(env?: ApiEnv): { url: string; key: string } | null {
  const url = getEnvVar(env, "NEXT_PUBLIC_SUPABASE_URL");
  const key = getEnvVar(env, "SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) return null;
  return { url: url.replace(/\/+$/, ""), key };
}

async function resolveActorRole(
  request: Request,
  env?: ApiEnv
): Promise<WalksUserRole | null> {
  const sb = getSupabaseAdminConfig(env);

  // In production with Supabase configured, verify Bearer token against Supabase Auth + profiles table
  if (sb) {
    const authHeader = request.headers.get("authorization") ?? "";
    const token = authHeader.toLowerCase().startsWith("bearer ")
      ? authHeader.slice(7).trim()
      : "";
    if (!token) return null;

    try {
      const userRes = await fetch(`${sb.url}/auth/v1/user`, {
        headers: {
          apikey: sb.key,
          Authorization: `Bearer ${token}`
        }
      });
      if (!userRes.ok) return null;
      const userJson = (await userRes.json()) as { id?: string };
      if (!userJson.id) return null;

      const profRes = await fetch(
        `${sb.url}/rest/v1/profiles?id=eq.${encodeURIComponent(userJson.id)}&select=walks_role`,
        {
          headers: {
            apikey: sb.key,
            Authorization: `Bearer ${sb.key}`
          }
        }
      );
      if (!profRes.ok) return "visitor";
      const rows = (await profRes.json()) as Array<{ walks_role?: string }>;
      const role = rows[0]?.walks_role;
      return isValidWalksUserRole(role) ? role : "visitor";
    } catch {
      return null;
    }
  }

  // Offline / sandbox / unit test mode: read explicit test actor header
  const headerRole = request.headers.get("x-walks-actor-role")?.trim().toLowerCase();
  if (isValidWalksUserRole(headerRole)) {
    return headerRole;
  }
  return null;
}

export async function handleGetWalksRoles(
  request: Request,
  env?: ApiEnv
): Promise<Response> {
  const actorRole = await resolveActorRole(request, env);
  if (!isWalksAdmin(actorRole)) {
    return jsonResponse(
      { error: "Only Nepal Walks admins can view and manage user roles." },
      403
    );
  }

  const sb = getSupabaseAdminConfig(env);
  if (sb) {
    try {
      const res = await fetch(
        `${sb.url}/rest/v1/profiles?select=id,email,full_name,walks_role,walks_editor_sites&order=created_at.desc`,
        {
          headers: {
            apikey: sb.key,
            Authorization: `Bearer ${sb.key}`
          }
        }
      );
      if (res.ok) {
        const rows = (await res.json()) as Array<{
          id: string;
          email: string;
          full_name?: string | null;
          walks_role?: string;
          walks_editor_sites?: string[];
        }>;
        const users: WalksUserRoleRecord[] = rows.map((row) => ({
          id: row.id,
          email: row.email,
          fullName: row.full_name?.trim() || row.email,
          walksRole: isValidWalksUserRole(row.walks_role)
            ? row.walks_role
            : "visitor",
          walksEditorSites: Array.isArray(row.walks_editor_sites)
            ? row.walks_editor_sites
            : []
        }));
        return jsonResponse({ users });
      }
    } catch {
      // Fall through to in-memory store
    }
  }

  return jsonResponse({ users: getRoleStore() });
}

export async function handleAssignWalksRole(
  request: Request,
  env?: ApiEnv
): Promise<Response> {
  const actorRole = await resolveActorRole(request, env);
  const body = await readJsonBody(request);
  if (!body) {
    return jsonResponse({ error: "Invalid JSON body" }, 400);
  }

  const userId = typeof body.userId === "string" ? body.userId.trim() : "";
  const nextRole = body.walksRole;
  const nextSites = Array.isArray(body.walksEditorSites)
    ? body.walksEditorSites.filter((s): s is string => typeof s === "string")
    : undefined;

  if (!userId) {
    return jsonResponse({ error: "userId is required" }, 400);
  }

  const sb = getSupabaseAdminConfig(env);
  if (sb) {
    try {
      const existingRes = await fetch(
        `${sb.url}/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}&select=id,email,full_name,walks_role,walks_editor_sites`,
        {
          headers: {
            apikey: sb.key,
            Authorization: `Bearer ${sb.key}`
          }
        }
      );
      if (!existingRes.ok) {
        return jsonResponse({ error: "Failed to lookup target user" }, 502);
      }
      const rows = (await existingRes.json()) as Array<{
        id: string;
        email: string;
        full_name?: string | null;
        walks_role?: string;
        walks_editor_sites?: string[];
      }>;
      const target = rows[0];
      if (!target) {
        return jsonResponse({ error: "User not found" }, 404);
      }

      const currentRole: WalksUserRole = isValidWalksUserRole(target.walks_role)
        ? target.walks_role
        : "visitor";
      const decision = canAssignWalksRole(actorRole, currentRole, nextRole);
      if (!decision.allowed) {
        return jsonResponse(
          { error: decision.reason ?? "Forbidden" },
          403
        );
      }

      const updatedSites =
        nextRole === "editor"
          ? (nextSites ?? target.walks_editor_sites ?? [])
          : [];
      const patchRes = await fetch(
        `${sb.url}/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}`,
        {
          method: "PATCH",
          headers: {
            apikey: sb.key,
            Authorization: `Bearer ${sb.key}`,
            "Content-Type": "application/json",
            Prefer: "return=representation"
          },
          body: JSON.stringify({
            walks_role: nextRole,
            walks_editor_sites: updatedSites,
            updated_at: new Date().toISOString()
          })
        }
      );
      if (!patchRes.ok) {
        return jsonResponse({ error: "Failed to update user role" }, 502);
      }

      return jsonResponse({
        ok: true,
        user: {
          id: target.id,
          email: target.email,
          fullName: target.full_name?.trim() || target.email,
          walksRole: nextRole,
          walksEditorSites: updatedSites
        }
      });
    } catch {
      return jsonResponse({ error: "Role update failed" }, 500);
    }
  }

  // In-memory store path (local dev & unit tests)
  const store = getRoleStore();
  const target = store.find((u) => u.id === userId);
  if (!target) {
    return jsonResponse({ error: "User not found" }, 404);
  }

  const decision = canAssignWalksRole(actorRole, target.walksRole, nextRole);
  if (!decision.allowed) {
    return jsonResponse({ error: decision.reason ?? "Forbidden" }, 403);
  }

  target.walksRole = nextRole as "editor" | "visitor";
  target.walksEditorSites =
    nextRole === "editor" ? (nextSites ?? target.walksEditorSites) : [];

  return jsonResponse({ ok: true, user: { ...target } });
}
