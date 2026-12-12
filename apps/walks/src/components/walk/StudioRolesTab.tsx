"use client";

import { getBrowserSupabaseClient, useAuthSession } from "@nepal-in-motion/auth";
import {
  ASSIGNABLE_WALKS_ROLES,
  type AssignableWalksRole,
  isWalksAdmin,
  type WalksUserRole
} from "@nepal-in-motion/shared";
import { useCallback, useEffect, useState } from "react";

interface ManagedUserRow {
  id: string;
  email: string;
  fullName: string;
  walksRole: WalksUserRole;
  walksEditorSites: string[];
}

async function buildAuthHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json"
  };
  const client = getBrowserSupabaseClient();
  if (client) {
    const { data } = await client.auth.getSession();
    const token = data.session?.access_token;
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  } else {
    headers["x-walks-actor-role"] = "admin";
  }
  return headers;
}

export function StudioRolesTab() {
  const { user, configured } = useAuthSession();
  const isAdmin = !configured || isWalksAdmin(user?.walksRole);

  const [users, setUsers] = useState<ManagedUserRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    setError(null);
    try {
      const headers = await buildAuthHeaders();
      const res = await fetch("/api/walks-roles", { headers });
      const data = (await res.json()) as {
        users?: ManagedUserRow[];
        error?: string;
      };
      if (!res.ok || !data.users) {
        setError(data.error ?? "Could not load Nepal Walks user roles.");
        return;
      }
      setUsers(data.users);
    } catch {
      setError("Network error while loading user roles.");
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const handleAssignRole = async (
    targetUser: ManagedUserRow,
    nextRole: AssignableWalksRole
  ) => {
    setSavingId(targetUser.id);
    setError(null);
    setStatus(null);
    try {
      const headers = await buildAuthHeaders();
      const res = await fetch("/api/walks-roles", {
        method: "POST",
        headers,
        body: JSON.stringify({
          userId: targetUser.id,
          walksRole: nextRole
        })
      });
      const data = (await res.json()) as {
        ok?: boolean;
        user?: ManagedUserRow;
        error?: string;
      };
      if (!res.ok || !data.user) {
        setError(data.error ?? "Role assignment failed.");
        return;
      }
      setUsers((prev) =>
        prev.map((u) => (u.id === targetUser.id ? data.user! : u))
      );
      setStatus(
        `Updated ${targetUser.email} to ${nextRole.toUpperCase()}.`
      );
    } catch {
      setError("Network error while updating role.");
    } finally {
      setSavingId(null);
    }
  };

  if (!isAdmin) {
    return (
      <div
        data-testid="studio-roles-forbidden"
        style={{
          padding: "12px",
          borderRadius: "var(--radius-sm)",
          backgroundColor: "var(--color-crimson-soft)",
          color: "var(--color-crimson-dark)",
          fontSize: "0.84rem",
          fontWeight: 600
        }}
      >
        Only Nepal Walks Admins can view or assign Editor and Visitor roles.
      </div>
    );
  }

  return (
    <div
      data-testid="studio-roles-tab"
      style={{ display: "flex", flexDirection: "column", gap: "10px" }}
    >
      <p style={{ margin: 0, fontSize: "0.84rem", color: "var(--color-ink-muted)" }}>
        Admins can assign <strong>Editor</strong> or <strong>Visitor</strong>{" "}
        roles to non-admin accounts. Admin accounts are managed only via
        database policy.
      </p>

      {status ? (
        <div
          role="status"
          style={{
            padding: "8px 10px",
            borderRadius: "var(--radius-sm)",
            backgroundColor: "var(--color-teal-soft)",
            color: "var(--color-teal-dark)",
            fontSize: "0.82rem",
            fontWeight: 600
          }}
        >
          {status}
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          style={{
            padding: "8px 10px",
            borderRadius: "var(--radius-sm)",
            backgroundColor: "var(--color-crimson-soft)",
            color: "var(--color-crimson-dark)",
            fontSize: "0.82rem",
            fontWeight: 600
          }}
        >
          {error}
        </div>
      ) : null}

      {loading ? (
        <p style={{ margin: 0, fontSize: "0.84rem", color: "var(--color-ink-muted)" }}>
          Loading users...
        </p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          {users.map((row) => {
            const isRowAdmin = row.walksRole === "admin";
            return (
              <div
                key={row.id}
                data-testid={`walks-role-row-${row.id}`}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "10px",
                  padding: "10px 12px",
                  borderRadius: "var(--radius-sm)",
                  border: "1px solid var(--color-border-strong)",
                  backgroundColor: "var(--color-bg-cream)"
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <strong style={{ display: "block", fontSize: "0.86rem" }}>
                    {row.fullName}
                  </strong>
                  <span
                    style={{
                      fontSize: "0.76rem",
                      color: "var(--color-ink-muted)"
                    }}
                  >
                    {row.email}
                  </span>
                </div>
                {isRowAdmin ? (
                  <span
                    style={{
                      fontSize: "0.74rem",
                      fontWeight: 700,
                      padding: "4px 8px",
                      borderRadius: "9999px",
                      backgroundColor: "var(--color-crimson-soft)",
                      color: "var(--color-crimson-dark)"
                    }}
                  >
                    ADMIN (LOCKED)
                  </span>
                ) : (
                  <div style={{ display: "flex", gap: "6px" }}>
                    {ASSIGNABLE_WALKS_ROLES.map((roleOpt) => {
                      const active = row.walksRole === roleOpt;
                      return (
                        <button
                          key={roleOpt}
                          type="button"
                          disabled={savingId === row.id || active}
                          className={`btn ${active ? "btn-primary" : "btn-secondary"}`}
                          style={{
                            fontSize: "0.74rem",
                            padding: "5px 9px",
                            minHeight: "30px"
                          }}
                          onClick={() => void handleAssignRole(row, roleOpt)}
                        >
                          {roleOpt === "editor" ? "Editor" : "Visitor"}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
