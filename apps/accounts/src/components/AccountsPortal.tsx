"use client";

import {
  getBrowserSupabaseClient,
  isSupabaseConfigured,
  resolveSafeRedirectUrl,
  supportsPasskeys,
  useAuthSession
} from "@nepal-in-motion/auth";
import { useSearchParams } from "next/navigation";
import { type FormEvent, useCallback, useEffect, useState } from "react";

interface PasskeyRecord {
  id: string;
  device_name: string;
  created_at: string;
}

function base64UrlToUint8Array(base64url: string): Uint8Array<ArrayBuffer> {
  const padded = base64url.replace(/-/g, "+").replace(/_/g, "/");
  const padding = "=".repeat((4 - (padded.length % 4)) % 4);
  const binary = atob(padded + padding);
  const buffer = new ArrayBuffer(binary.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function arrayBufferToBase64Url(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

const PORTAL_APP_URL =
  process.env.NEXT_PUBLIC_PORTAL_URL || "https://nepalinmotion.com";
const INVITES_APP_URL =
  process.env.NEXT_PUBLIC_INVITES_APP_URL || "https://invites.nepalinmotion.com";
const WALKS_APP_URL =
  process.env.NEXT_PUBLIC_WALKS_APP_URL || "https://walks.nepalinmotion.com";
const MAKES_APP_URL =
  process.env.NEXT_PUBLIC_MAKES_APP_URL || "https://makes.nepalinmotion.com";

export function AccountsPortal() {
  const searchParams = useSearchParams();
  const nextRaw = searchParams.get("next");
  const safeNext = resolveSafeRedirectUrl(nextRaw, PORTAL_APP_URL);
  const { user, loading, configured, signOut } = useAuthSession();

  const [email, setEmail] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [passkeySupported, setPasskeySupported] = useState(false);

  // Profile & passkeys state (when signed in)
  const [fullName, setFullName] = useState("");
  const [emergencyContactName, setEmergencyContactName] = useState("");
  const [emergencyContactPhone, setEmergencyContactPhone] = useState("");
  const [passkeys, setPasskeys] = useState<PasskeyRecord[]>([]);
  const [deviceName, setDeviceName] = useState("This device");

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

  const clearAlerts = () => {
    setStatusMessage(null);
    setErrorMessage(null);
  };

  const handleOAuthSignIn = async (provider: "google" | "facebook") => {
    clearAlerts();
    const client = getBrowserSupabaseClient();
    if (!client) {
      setErrorMessage("Supabase is not configured yet.");
      return;
    }
    setBusy(true);
    try {
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`;
      const { error } = await client.auth.signInWithOAuth({
        provider,
        options: { redirectTo }
      });
      if (error) setErrorMessage(error.message);
    } finally {
      setBusy(false);
    }
  };

  const handleSendEmailOtp = async (event: FormEvent) => {
    event.preventDefault();
    clearAlerts();
    const client = getBrowserSupabaseClient();
    if (!client) {
      setErrorMessage("Supabase is not configured yet.");
      return;
    }
    const trimmed = email.trim();
    if (!trimmed) {
      setErrorMessage("Enter your email address.");
      return;
    }
    setBusy(true);
    try {
      const emailRedirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`;
      const { error } = await client.auth.signInWithOtp({
        email: trimmed,
        options: {
          shouldCreateUser: true,
          emailRedirectTo
        }
      });
      if (error) {
        setErrorMessage(error.message);
      } else {
        setOtpSent(true);
        setStatusMessage(
          `We sent a magic link and 6-digit code to ${trimmed}. Click the link or enter the code below.`
        );
      }
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyEmailOtp = async (event: FormEvent) => {
    event.preventDefault();
    clearAlerts();
    const client = getBrowserSupabaseClient();
    if (!client) return;
    setBusy(true);
    try {
      const { error } = await client.auth.verifyOtp({
        email: email.trim(),
        token: otpCode.trim(),
        type: "email"
      });
      if (error) {
        setErrorMessage(error.message);
      } else {
        setStatusMessage("Signed in! Redirecting...");
        window.location.assign(safeNext);
      }
    } finally {
      setBusy(false);
    }
  };

  const handlePasskeySignIn = async () => {
    clearAlerts();
    if (!passkeySupported) {
      setErrorMessage("Passkeys are not supported on this browser.");
      return;
    }
    setBusy(true);
    try {
      const challengeRes = await fetch("/api/passkeys/challenge", {
        method: "POST"
      });
      const challengeData = (await challengeRes.json()) as {
        challenge?: string;
        rpId?: string;
        error?: string;
      };
      if (!challengeRes.ok || !challengeData.challenge) {
        setErrorMessage(challengeData.error ?? "Failed to start passkey sign-in.");
        return;
      }

      const credential = (await navigator.credentials.get({
        publicKey: {
          challenge: base64UrlToUint8Array(challengeData.challenge),
          rpId: challengeData.rpId || window.location.hostname,
          userVerification: "preferred"
        }
      })) as PublicKeyCredential | null;

      if (!credential) {
        setErrorMessage("Passkey sign-in was cancelled.");
        return;
      }

      const response = credential.response as AuthenticatorAssertionResponse;
      const verifyRes = await fetch("/api/passkeys/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          credentialId: credential.id,
          clientDataJSON: arrayBufferToBase64Url(response.clientDataJSON),
          authenticatorData: arrayBufferToBase64Url(response.authenticatorData),
          signature: arrayBufferToBase64Url(response.signature)
        })
      });
      const verifyData = (await verifyRes.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (!verifyRes.ok) {
        setErrorMessage(verifyData.error ?? "Passkey verification failed.");
        return;
      }
      setStatusMessage(
        verifyData.message ?? "Passkey verified! Redirecting..."
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Passkey sign-in failed."
      );
    } finally {
      setBusy(false);
    }
  };

  const handleRegisterPasskey = async () => {
    clearAlerts();
    if (!user || !passkeySupported) return;
    setBusy(true);
    try {
      const challengeRes = await fetch("/api/passkeys/challenge", {
        method: "POST"
      });
      const challengeData = (await challengeRes.json()) as {
        challenge?: string;
        rpId?: string;
        error?: string;
      };
      if (!challengeRes.ok || !challengeData.challenge) {
        setErrorMessage(
          challengeData.error ?? "Failed to create passkey challenge."
        );
        return;
      }

      const userIdBytes = new TextEncoder().encode(user.id);
      const credential = (await navigator.credentials.create({
        publicKey: {
          challenge: base64UrlToUint8Array(challengeData.challenge),
          rp: {
            name: "Nepal in Motion",
            id: challengeData.rpId || window.location.hostname
          },
          user: {
            id: userIdBytes,
            name: user.email,
            displayName: fullName || user.email
          },
          pubKeyCredParams: [
            { alg: -7, type: "public-key" },
            { alg: -257, type: "public-key" }
          ],
          authenticatorSelection: {
            residentKey: "preferred",
            userVerification: "preferred"
          },
          timeout: 60000
        }
      })) as PublicKeyCredential | null;

      if (!credential) {
        setErrorMessage("Passkey creation was cancelled.");
        return;
      }

      const attestation = credential.response as AuthenticatorAttestationResponse;
      const publicKeyBuf = attestation.getPublicKey?.();
      const registerRes = await fetch("/api/passkeys/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          credentialId: credential.id,
          publicKey: publicKeyBuf
            ? arrayBufferToBase64Url(publicKeyBuf)
            : arrayBufferToBase64Url(attestation.attestationObject),
          deviceName: deviceName.trim() || "Passkey device",
          transports: attestation.getTransports?.() ?? []
        })
      });
      const registerData = (await registerRes.json()) as {
        ok?: boolean;
        error?: string;
      };
      if (!registerRes.ok) {
        setErrorMessage(registerData.error ?? "Failed to save passkey.");
        return;
      }
      setStatusMessage("Passkey registered for passwordless sign-in.");
      await loadAccountDetails();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to register passkey."
      );
    } finally {
      setBusy(false);
    }
  };

  const handleRevokePasskey = async (id: string) => {
    clearAlerts();
    const client = getBrowserSupabaseClient();
    if (!client) return;
    const { error } = await client.from("user_passkeys").delete().eq("id", id);
    if (error) {
      setErrorMessage(error.message);
    } else {
      setPasskeys((prev) => prev.filter((item) => item.id !== id));
      setStatusMessage("Passkey removed.");
    }
  };

  const handleSaveProfile = async (event: FormEvent) => {
    event.preventDefault();
    clearAlerts();
    const client = getBrowserSupabaseClient();
    if (!client || !user) return;
    setBusy(true);
    try {
      const { error } = await client.from("profiles").upsert({
        id: user.id,
        email: user.email,
        full_name: fullName.trim() || null,
        emergency_contact_name: emergencyContactName.trim() || null,
        emergency_contact_phone: emergencyContactPhone.trim() || null,
        updated_at: new Date().toISOString()
      });
      if (error) {
        setErrorMessage(error.message);
      } else {
        setStatusMessage("Profile saved.");
      }
    } finally {
      setBusy(false);
    }
  };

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
        </nav>
      </header>

      {!supabaseReady && (
        <section
          className="accounts-banner accounts-banner--warn"
          data-testid="supabase-setup-banner"
        >
          <strong>Supabase Auth not connected yet.</strong> Add{" "}
          <span className="accounts-code">NEXT_PUBLIC_SUPABASE_URL</span>,{" "}
          <span className="accounts-code">NEXT_PUBLIC_SUPABASE_ANON_KEY</span>,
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
        <section className="accounts-card" data-testid="passwordless-signin-card">
          <span className="accounts-badge">Zero Passwords · Single Sign-On</span>
          <h1 className="accounts-heading">Sign in to Nepal in Motion</h1>
          <p className="accounts-sub">
            One passwordless account works across{" "}
            <strong>Nepal Invites</strong>, <strong>Nepal Walks</strong>,{" "}
            <strong>Nepal Makes</strong>, and every{" "}
            <strong>nepalinmotion.com</strong> project. We never ask for or
            store a password.
          </p>

          <div className="accounts-stack">
            <button
              type="button"
              className="accounts-btn accounts-btn--primary"
              onClick={() => void handleOAuthSignIn("google")}
              disabled={busy || !supabaseReady}
              data-testid="signin-google-btn"
            >
              Continue with Google
            </button>

            <button
              type="button"
              className="accounts-btn accounts-btn--facebook"
              onClick={() => void handleOAuthSignIn("facebook")}
              disabled={busy || !supabaseReady}
              data-testid="signin-facebook-btn"
            >
              Continue with Facebook
            </button>

            <button
              type="button"
              className="accounts-btn accounts-btn--teal"
              onClick={handlePasskeySignIn}
              disabled={busy || !passkeySupported || !supabaseReady}
              data-testid="signin-passkey-btn"
            >
              {passkeySupported
                ? "Sign in with Passkey (Face ID / Touch ID)"
                : "Passkeys unavailable in this browser"}
            </button>
          </div>

          <div className="accounts-divider">or use your email</div>

          {!otpSent ? (
            <form
              className="accounts-stack"
              onSubmit={handleSendEmailOtp}
              data-testid="email-otp-form"
            >
              <div className="accounts-field">
                <label htmlFor="accounts-email">Email address</label>
                <input
                  id="accounts-email"
                  type="email"
                  autoComplete="email webauthn"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <button
                type="submit"
                className="accounts-btn"
                disabled={busy || !supabaseReady}
              >
                Send Magic Link &amp; 6-Digit Code
              </button>
            </form>
          ) : (
            <form
              className="accounts-stack"
              onSubmit={handleVerifyEmailOtp}
              data-testid="verify-otp-form"
            >
              <div className="accounts-field">
                <label htmlFor="accounts-otp">6-digit code sent to {email}</label>
                <input
                  id="accounts-otp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  placeholder="123456"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  required
                />
              </div>
              <div className="accounts-row">
                <button
                  type="submit"
                  className="accounts-btn accounts-btn--primary"
                  disabled={busy}
                >
                  Verify 6-Digit Code
                </button>
                <button
                  type="button"
                  className="accounts-btn"
                  onClick={() => {
                    setOtpSent(false);
                    setOtpCode("");
                  }}
                >
                  Use another email
                </button>
              </div>
            </form>
          )}
        </section>
      ) : (
        <>
          <section className="accounts-card" data-testid="account-dashboard">
            <span className="accounts-badge">Signed In · Passwordless SSO</span>
            <h1 className="accounts-heading">
              {fullName || user.email}
            </h1>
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
                Nepal in Motion Hub
              </a>
              <a className="accounts-btn" href={INVITES_APP_URL}>
                Nepal Invites
              </a>
              <a className="accounts-btn" href={WALKS_APP_URL}>
                Nepal Walks
              </a>
              <a className="accounts-btn" href={MAKES_APP_URL}>
                Nepal Makes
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

          <section className="accounts-card">
            <h2 style={{ marginTop: 0, fontFamily: "var(--font-serif)" }}>
              Profile &amp; Safety Contact
            </h2>
            <form className="accounts-stack" onSubmit={handleSaveProfile}>
              <div className="accounts-field">
                <label htmlFor="profile-name">Full name</label>
                <input
                  id="profile-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your display name"
                />
              </div>
              <div className="accounts-field">
                <label htmlFor="profile-emergency-name">
                  Emergency contact name (for SOS &amp; trekking safety)
                </label>
                <input
                  id="profile-emergency-name"
                  type="text"
                  value={emergencyContactName}
                  onChange={(e) => setEmergencyContactName(e.target.value)}
                  placeholder="Contact person's full name"
                />
              </div>
              <div className="accounts-field">
                <label htmlFor="profile-emergency-phone">
                  Emergency contact phone
                </label>
                <input
                  id="profile-emergency-phone"
                  type="tel"
                  value={emergencyContactPhone}
                  onChange={(e) => setEmergencyContactPhone(e.target.value)}
                  placeholder="+977 98..."
                />
              </div>
              <div>
                <button
                  type="submit"
                  className="accounts-btn accounts-btn--teal"
                  disabled={busy}
                >
                  Save Profile
                </button>
              </div>
            </form>
          </section>

          <section className="accounts-card">
            <h2 style={{ marginTop: 0, fontFamily: "var(--font-serif)" }}>
              Passkeys on Your Devices
            </h2>
            <p className="accounts-muted">
              Register Face ID, Touch ID, or a hardware security key for
              one-tap passwordless sign-in.
            </p>
            <div className="accounts-row">
              <input
                aria-label="Passkey device label"
                type="text"
                value={deviceName}
                onChange={(e) => setDeviceName(e.target.value)}
                placeholder="e.g. MacBook Touch ID"
                style={{
                  flex: "1 1 200px",
                  padding: "10px 12px",
                  borderRadius: "10px",
                  border: "1px solid var(--color-border-strong)"
                }}
              />
              <button
                type="button"
                className="accounts-btn accounts-btn--primary"
                onClick={handleRegisterPasskey}
                disabled={busy || !passkeySupported}
              >
                Add Passkey
              </button>
            </div>

            {passkeys.length > 0 ? (
              <ul className="accounts-passkey-list">
                {passkeys.map((key) => (
                  <li key={key.id} className="accounts-passkey-item">
                    <div>
                      <strong>{key.device_name}</strong>
                      <div className="accounts-muted">
                        Added {new Date(key.created_at).toLocaleDateString()}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="accounts-btn"
                      onClick={() => void handleRevokePasskey(key.id)}
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="accounts-muted" style={{ marginTop: "12px" }}>
                No passkeys registered yet.
              </p>
            )}
          </section>
        </>
      )}
    </main>
  );
}
