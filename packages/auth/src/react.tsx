"use client";

import { useEffect, useState } from "react";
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

    client.auth
      .getUser()
      .then(({ data }: { data: { user: RawAuthUser | null } }) => {
        if (!mounted) return;
        setUser(mapUser(data.user));
        setLoading(false);
      });

    const { data: sub } = client.auth.onAuthStateChange(
      (_event: string, session: { user: RawAuthUser | null } | null) => {
        if (!mounted) return;
        setUser(mapUser(session?.user ?? null));
        setLoading(false);
      }
    );

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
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
  const { user, loading } = useAuthSession();
  const cfg = readAuthConfig();
  const [returnUrl, setReturnUrl] = useState("https://www.nepalinvites.com");

  useEffect(() => {
    setReturnUrl(
      returnPath
        ? `${window.location.origin}${returnPath}`
        : window.location.href
    );
  }, [returnPath]);

  const accountHref = buildAccountsSignInUrl(returnUrl, cfg.accountsUrl);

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
      <a
        href={cfg.accountsUrl}
        data-testid="shared-account-badge"
        title={`Signed in as ${user.email} · Manage Nepal Invites Account`}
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
          textDecoration: "none",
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
      </a>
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
      Sign In
    </a>
  );
}
