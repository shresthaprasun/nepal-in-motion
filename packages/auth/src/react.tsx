"use client";

import { useEffect, useRef, useState } from "react";
import { getBrowserSupabaseClient } from "./browser.js";
import {
  buildAccountsSignInUrl,
  isSupabaseConfigured,
  readAuthConfig,
  type AuthUserSummary
} from "./config.js";

export interface UseAuthSessionResult {
  user: AuthUserSummary | null;
  loading: boolean;
  configured: boolean;
  signOut: () => Promise<void>;
}

export function useAuthSession(): UseAuthSessionResult {
  const configured = isSupabaseConfigured();
  const [user, setUser] = useState<AuthUserSummary | null>(null);
  const [loading, setLoading] = useState<boolean>(configured);

  useEffect(() => {
    const client = getBrowserSupabaseClient();
    if (!client) {
      setLoading(false);
      return;
    }

    let mounted = true;
    type RawAuthUser = {
      id: string;
      email?: string;
      user_metadata?: Record<string, unknown>;
      app_metadata?: Record<string, unknown>;
    };

    const mapUser = (raw: RawAuthUser | null): AuthUserSummary | null => {
      if (!raw) return null;
      return {
        id: raw.id,
        email: raw.email ?? "",
        fullName:
          typeof raw.user_metadata?.full_name === "string"
            ? raw.user_metadata.full_name
            : typeof raw.user_metadata?.name === "string"
              ? raw.user_metadata.name
              : undefined,
        avatarUrl:
          typeof raw.user_metadata?.avatar_url === "string"
            ? raw.user_metadata.avatar_url
            : undefined,
        provider:
          typeof raw.app_metadata?.provider === "string"
            ? raw.app_metadata.provider
            : undefined
      };
    };

    const hydrateProfileRoles = async (
      baseUser: AuthUserSummary
    ): Promise<AuthUserSummary> => {
      try {
        const { data: profile } = await client
          .from("profiles")
          .select("full_name, invites_host_type, walks_role, walks_editor_sites")
          .eq("id", baseUser.id)
          .maybeSingle();

        if (!profile) {
          return { ...baseUser, walksRole: "visitor", walksEditorSites: [] };
        }

        const rawRole = profile.walks_role;
        const walksRole =
          rawRole === "admin" || rawRole === "editor" || rawRole === "visitor"
            ? rawRole
            : "visitor";
        const rawHost = profile.invites_host_type;
        const invitesHostType =
          rawHost === "individual" ||
          rawHost === "group" ||
          rawHost === "organization"
            ? rawHost
            : null;

        return {
          ...baseUser,
          fullName:
            typeof profile.full_name === "string" && profile.full_name.trim()
              ? profile.full_name
              : baseUser.fullName,
          invitesHostType,
          walksRole,
          walksEditorSites: Array.isArray(profile.walks_editor_sites)
            ? (profile.walks_editor_sites as string[])
            : []
        };
      } catch {
        return { ...baseUser, walksRole: "visitor", walksEditorSites: [] };
      }
    };

    const applyRawUser = (raw: RawAuthUser | null) => {
      const mapped = mapUser(raw);
      if (!mapped) {
        if (mounted) {
          setUser(null);
          setLoading(false);
        }
        return;
      }
      void hydrateProfileRoles(mapped).then((enriched) => {
        if (!mounted) return;
        setUser(enriched);
        setLoading(false);
      });
    };

    const syncUser = () => {
      client.auth
        .getUser()
        .then(({ data }: { data: { user: RawAuthUser | null } }) => {
          if (!mounted) return;
          applyRawUser(data.user);
        })
        .catch(() => {
          if (!mounted) return;
          setLoading(false);
        });
    };

    syncUser();

    const { data: sub } = client.auth.onAuthStateChange(
      (_event: string, session: { user: RawAuthUser | null } | null) => {
        if (!mounted) return;
        applyRawUser(session?.user ?? null);
      }
    );

    const onFocus = () => syncUser();
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") syncUser();
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  const signOut = async () => {
    const client = getBrowserSupabaseClient();
    if (client) {
      await client.auth.signOut();
    }
    setUser(null);
  };

  return { user, loading, configured, signOut };
}

export interface AccountBadgeProps {
  compact?: boolean;
  returnPath?: string;
}

export function AccountBadge({ compact = false, returnPath }: AccountBadgeProps) {
  const { user, loading, signOut } = useAuthSession();
  const cfg = readAuthConfig();
  const [returnUrl, setReturnUrl] = useState("https://nepalinmotion.com");
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setReturnUrl(
      returnPath
        ? `${window.location.origin}${returnPath}`
        : window.location.href
    );
  }, [returnPath]);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  const accountHref = buildAccountsSignInUrl(returnUrl, cfg.accountsUrl);

  const handleLogout = async () => {
    setSigningOut(true);
    try {
      await signOut();
      setMenuOpen(false);
    } finally {
      setSigningOut(false);
    }
  };

  if (loading) {
    return (
      <span
        style={{
          fontSize: "0.78rem",
          color: "var(--color-ink-subtle)",
          padding: "6px 10px"
        }}
      >
        ...
      </span>
    );
  }

  if (user) {
    const label = user.fullName || user.email.split("@")[0] || "Account";
    return (
      <div
        ref={containerRef}
        style={{
          position: "relative",
          display: "inline-flex",
          alignItems: "center"
        }}
      >
        <button
          type="button"
          data-testid="shared-account-badge"
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          title={`Signed in as ${user.email}`}
          onClick={() => setMenuOpen((prev) => !prev)}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            padding: compact ? "5px 10px" : "6px 12px",
            borderRadius: "9999px",
            border: "1px solid var(--color-border-strong)",
            backgroundColor: "var(--color-bg-card)",
            color: "var(--color-ink)",
            fontSize: "0.8rem",
            fontWeight: 700,
            cursor: "pointer",
            whiteSpace: "nowrap"
          }}
        >
          <span
            aria-hidden="true"
            style={{
              width: "20px",
              height: "20px",
              borderRadius: "9999px",
              backgroundColor: "var(--color-teal)",
              color: "#ffffff",
              fontSize: "0.68rem",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center"
            }}
          >
            {label.slice(0, 1).toUpperCase()}
          </span>
          <span>{label}</span>
        </button>

        {menuOpen ? (
          <div
            role="menu"
            data-testid="shared-account-menu"
            aria-label="Account menu"
            style={{
              position: "absolute",
              top: "calc(100% + 8px)",
              right: 0,
              minWidth: "210px",
              padding: "8px",
              borderRadius: "12px",
              border: "1px solid var(--color-border-strong)",
              backgroundColor: "var(--color-bg-card)",
              boxShadow: "0 12px 28px rgba(28, 25, 23, 0.16)",
              zIndex: 60,
              display: "flex",
              flexDirection: "column",
              gap: "4px"
            }}
          >
            <div
              style={{
                padding: "6px 10px",
                borderBottom: "1px solid var(--color-border)",
                marginBottom: "4px"
              }}
            >
              <div
                style={{
                  fontSize: "0.82rem",
                  fontWeight: 700,
                  color: "var(--color-ink)"
                }}
              >
                {label}
              </div>
              <div
                style={{
                  fontSize: "0.74rem",
                  color: "var(--color-ink-muted)",
                  overflow: "hidden",
                  textOverflow: "ellipsis"
                }}
              >
                {user.email}
              </div>
            </div>

            <a
              role="menuitem"
              href={cfg.accountsUrl}
              data-testid="shared-manage-account-link"
              style={{
                display: "block",
                padding: "8px 10px",
                borderRadius: "8px",
                fontSize: "0.82rem",
                fontWeight: 600,
                color: "var(--color-ink)",
                textDecoration: "none"
              }}
            >
              Manage Account &amp; Passkeys
            </a>

            <button
              type="button"
              role="menuitem"
              data-testid="shared-logout-btn"
              disabled={signingOut}
              onClick={() => void handleLogout()}
              style={{
                width: "100%",
                textAlign: "left",
                padding: "8px 10px",
                borderRadius: "8px",
                border: "none",
                backgroundColor: "var(--color-crimson-soft)",
                color: "var(--color-crimson-dark)",
                fontSize: "0.82rem",
                fontWeight: 700,
                cursor: signingOut ? "wait" : "pointer"
              }}
            >
              {signingOut ? "Logging out..." : "Log Out"}
            </button>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <a
      href={accountHref}
      data-testid="shared-signin-link"
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "5px",
        padding: compact ? "5px 10px" : "7px 13px",
        borderRadius: "9999px",
        border: "1px solid var(--color-crimson)",
        backgroundColor: "var(--color-crimson-soft)",
        color: "var(--color-crimson-dark)",
        fontSize: "0.82rem",
        fontWeight: 700,
        textDecoration: "none",
        whiteSpace: "nowrap"
      }}
    >
      Log In
    </a>
  );
}
