"use client";

import {
  getBrowserSupabaseClient,
  isSupabaseConfigured,
  resolveSafeRedirectUrl,
  supportsPasskeys,
  useAuthSession
} from "@nepal-in-motion/auth";
import {
  getEcosystemUrls,
  INVITES_HOST_TYPE_META
} from "@nepal-in-motion/shared";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import type { PasskeyRecord } from "../lib/webauthn";
import { PasskeysCard } from "./PasskeysCard";
import { ProfileCard } from "./ProfileCard";
import { SignInCard } from "./SignInCard";

const {
  portal: PORTAL_APP_URL,
  invites: INVITES_APP_URL,
  walks: WALKS_APP_URL,
  makes: MAKES_APP_URL,
  competes: COMPETES_APP_URL,
  invests: INVESTS_APP_URL,
  innovates: INNOVATES_APP_URL
} = getEcosystemUrls();

export function AccountsPortal() {
  const searchParams = useSearchParams();
  const nextRaw = searchParams.get("next");
  const safeNext = resolveSafeRedirectUrl(nextRaw, PORTAL_APP_URL);
  const { user, loading, configured, signOut } = useAuthSession();

  const [busy, setBusy] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [passkeySupported, setPasskeySupported] = useState(false);

  const [fullName, setFullName] = useState("");
  const [emergencyContactName, setEmergencyContactName] = useState("");
  const [emergencyContactPhone, setEmergencyContactPhone] = useState("");
  const [passkeys, setPasskeys] = useState<PasskeyRecord[]>([]);

  useEffect(() => {
    setPasskeySupported(supportsPasskeys());
  }, []);

  const loadAccountDetails = useCallback(async () => {
    const client = getBrowserSupabaseClient();
    if (!client || !user) return;

    const [{ data: profile }, { data: keys }] = await Promise.all([
      client
        .from("profiles")
        .select("full_name, emergency_contact_name, emergency_contact_phone")
        .eq("id", user.id)
        .maybeSingle(),
      client
        .from("user_passkeys")
        .select("id, device_name, created_at")
        .order("created_at", { ascending: false })
    ]);

    if (profile) {
      setFullName(profile.full_name ?? user.fullName ?? "");
      setEmergencyContactName(profile.emergency_contact_name ?? "");
      setEmergencyContactPhone(profile.emergency_contact_phone ?? "");
    } else {
      setFullName(user.fullName ?? "");
    }

    if (Array.isArray(keys)) {
      setPasskeys(keys as PasskeyRecord[]);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      void loadAccountDetails();
    }
  }, [user, loadAccountDetails]);

  const supabaseReady = configured && isSupabaseConfigured();

  return (
    <main className="accounts-shell">
      <header className="accounts-topbar">
        <a className="accounts-brand" href={PORTAL_APP_URL}>
          <span className="accounts-brand-mark" aria-hidden="true">
            NM
          </span>
          <span className="accounts-brand-title">Nepal in Motion Accounts</span>
        </a>
        <nav className="accounts-nav-links" aria-label="Nepal in Motion apps">
          <a href={PORTAL_APP_URL}>nepalinmotion.com</a>
          <a href={INVITES_APP_URL}>Invites</a>
          <a href={WALKS_APP_URL}>Walks</a>
          <a href={MAKES_APP_URL}>Makes</a>
          <a href={COMPETES_APP_URL}>Competes</a>
          <a href={INVESTS_APP_URL}>Invests</a>
          <a href={INNOVATES_APP_URL}>Innovates</a>
        </nav>
      </header>

      {!supabaseReady && (
        <section
          className="accounts-banner accounts-banner--warn"
          data-testid="supabase-setup-banner"
        >
          <strong>Supabase Auth not connected yet.</strong> Add{" "}
          <span className="accounts-code">NEXT_PUBLIC_SUPABASE_URL</span>,{" "}
          <span className="accounts-code">
            NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
          </span>{" "}
          (or{" "}
          <span className="accounts-code">NEXT_PUBLIC_SUPABASE_ANON_KEY</span>),
          and{" "}
          <span className="accounts-code">
            NEXT_PUBLIC_COOKIE_DOMAIN=.nepalinmotion.com
          </span>{" "}
          in Vercel / <span className="accounts-code">.env.local</span>, and run{" "}
          <span className="accounts-code">
            supabase/migrations/001_passwordless_auth.sql
          </span>{" "}
          in your Supabase SQL editor.
        </section>
      )}

      {statusMessage && (
        <div className="accounts-banner accounts-banner--ok" role="status">
          {statusMessage}
        </div>
      )}

      {errorMessage && (
        <div className="accounts-banner accounts-banner--error" role="alert">
          {errorMessage}
        </div>
      )}

      {loading ? (
        <section className="accounts-card">
          <p className="accounts-muted">Checking your session...</p>
        </section>
      ) : !user ? (
        <SignInCard
          safeNext={safeNext}
          supabaseReady={supabaseReady}
          passkeySupported={passkeySupported}
          busy={busy}
          onBusyChange={setBusy}
          onStatus={setStatusMessage}
          onError={setErrorMessage}
        />
      ) : (
        <>
          <section className="accounts-card" data-testid="account-dashboard">
            <div className="accounts-row" style={{ marginBottom: "8px" }}>
              <span className="accounts-badge">Signed In · Passwordless SSO</span>
              <span
                className="accounts-badge"
                data-testid="walks-role-badge"
              >
                Walks Role: {(user.walksRole ?? "visitor").toUpperCase()}
              </span>
              {user.invitesHostType ? (
                <span
                  className="accounts-badge"
                  data-testid="invites-host-type-badge"
                >
                  Invites Host:{" "}
                  {INVITES_HOST_TYPE_META[user.invitesHostType].label.en}
                </span>
              ) : null}
            </div>
            <h1 className="accounts-heading">{fullName || user.email}</h1>
            <p className="accounts-sub">
              Signed in as <strong>{user.email}</strong>
              {user.provider ? ` via ${user.provider}` : ""}. Your session is
              shared across all Nepal in Motion apps.
            </p>
            <div className="accounts-row">
              <a className="accounts-btn accounts-btn--primary" href={safeNext}>
                Continue to App
              </a>
              <a className="accounts-btn" href={PORTAL_APP_URL}>
                Portal
              </a>
              <a className="accounts-btn" href={INVITES_APP_URL}>
                Invites
              </a>
              <a className="accounts-btn" href={WALKS_APP_URL}>
                Walks
              </a>
              <a className="accounts-btn" href={MAKES_APP_URL}>
                Makes
              </a>
              <a className="accounts-btn" href={COMPETES_APP_URL}>
                Competes
              </a>
              <a className="accounts-btn" href={INVESTS_APP_URL}>
                Invests
              </a>
              <a className="accounts-btn" href={INNOVATES_APP_URL}>
                Innovates
              </a>
              <button
                type="button"
                className="accounts-btn"
                onClick={() => void signOut()}
              >
                Sign Out Everywhere
              </button>
            </div>
          </section>

          <ProfileCard
            user={user}
            fullName={fullName}
            emergencyContactName={emergencyContactName}
            emergencyContactPhone={emergencyContactPhone}
            busy={busy}
            onFullNameChange={setFullName}
            onEmergencyNameChange={setEmergencyContactName}
            onEmergencyPhoneChange={setEmergencyContactPhone}
            onBusyChange={setBusy}
            onStatus={setStatusMessage}
            onError={setErrorMessage}
          />

          <PasskeysCard
            user={user}
            fullName={fullName}
            passkeys={passkeys}
            passkeySupported={passkeySupported}
            busy={busy}
            onBusyChange={setBusy}
            onPasskeysUpdated={loadAccountDetails}
            onPasskeyRemoved={(id) =>
              setPasskeys((prev) => prev.filter((item) => item.id !== id))
            }
            onStatus={setStatusMessage}
            onError={setErrorMessage}
          />
        </>
      )}
    </main>
  );
}
