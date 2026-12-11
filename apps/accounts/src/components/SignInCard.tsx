"use client";

import { getBrowserSupabaseClient } from "@nepal-in-motion/auth";
import { type FormEvent, useState } from "react";
import {
  arrayBufferToBase64Url,
  base64UrlToUint8Array
} from "../lib/webauthn";

export interface SignInCardProps {
  safeNext: string;
  supabaseReady: boolean;
  passkeySupported: boolean;
  busy: boolean;
  onBusyChange: (busy: boolean) => void;
  onStatus: (message: string | null) => void;
  onError: (message: string | null) => void;
}

export function SignInCard({
  safeNext,
  supabaseReady,
  passkeySupported,
  busy,
  onBusyChange,
  onStatus,
  onError
}: SignInCardProps) {
  const [email, setEmail] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");

  const clearAlerts = () => {
    onStatus(null);
    onError(null);
  };

  const handleOAuthSignIn = async (provider: "google" | "facebook") => {
    clearAlerts();
    const client = getBrowserSupabaseClient();
    if (!client) {
      onError("Supabase is not configured yet.");
      return;
    }
    onBusyChange(true);
    try {
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`;
      const { error } = await client.auth.signInWithOAuth({
        provider,
        options: { redirectTo }
      });
      if (error) onError(error.message);
    } finally {
      onBusyChange(false);
    }
  };

  const handleSendEmailOtp = async (event: FormEvent) => {
    event.preventDefault();
    clearAlerts();
    const client = getBrowserSupabaseClient();
    if (!client) {
      onError("Supabase is not configured yet.");
      return;
    }
    const trimmed = email.trim();
    if (!trimmed) {
      onError("Enter your email address.");
      return;
    }
    onBusyChange(true);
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
        onError(error.message);
      } else {
        setOtpSent(true);
        onStatus(
          `We sent a magic link and 6-digit code to ${trimmed}. Click the link or enter the code below.`
        );
      }
    } finally {
      onBusyChange(false);
    }
  };

  const handleVerifyEmailOtp = async (event: FormEvent) => {
    event.preventDefault();
    clearAlerts();
    const client = getBrowserSupabaseClient();
    if (!client) return;
    onBusyChange(true);
    try {
      const { error } = await client.auth.verifyOtp({
        email: email.trim(),
        token: otpCode.trim(),
        type: "email"
      });
      if (error) {
        onError(error.message);
      } else {
        onStatus("Signed in! Redirecting...");
        window.location.assign(safeNext);
      }
    } finally {
      onBusyChange(false);
    }
  };

  const handlePasskeySignIn = async () => {
    clearAlerts();
    if (!passkeySupported) {
      onError("Passkeys are not supported on this browser.");
      return;
    }
    onBusyChange(true);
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
        onError(challengeData.error ?? "Failed to start passkey sign-in.");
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
        onError("Passkey sign-in was cancelled.");
        return;
      }

      const response = credential.response as AuthenticatorAssertionResponse;
      const verifyRes = await fetch("/api/passkeys/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          credentialId: credential.id,
          clientDataJSON: arrayBufferToBase64Url(response.clientDataJSON),
          authenticatorData: arrayBufferToBase64Url(
            response.authenticatorData
          ),
          signature: arrayBufferToBase64Url(response.signature)
        })
      });
      const verifyData = (await verifyRes.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (!verifyRes.ok) {
        onError(verifyData.error ?? "Passkey verification failed.");
        return;
      }
      onStatus(verifyData.message ?? "Passkey verified! Redirecting...");
    } catch (err) {
      onError(err instanceof Error ? err.message : "Passkey sign-in failed.");
    } finally {
      onBusyChange(false);
    }
  };

  return (
    <section className="accounts-card" data-testid="passwordless-signin-card">
      <span className="accounts-badge">Zero Passwords · Single Sign-On</span>
      <h1 className="accounts-heading">Sign in to Nepal in Motion</h1>
      <p className="accounts-sub">
        One passwordless account works across <strong>Nepal Invites</strong>,{" "}
        <strong>Nepal Walks</strong>, <strong>Nepal Makes</strong>,{" "}
        <strong>Nepal Competes</strong>, <strong>Nepal Invests</strong>, and{" "}
        <strong>Nepal Innovates</strong>. We never ask for or store a password.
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
          onClick={() => void handlePasskeySignIn()}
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
  );
}
