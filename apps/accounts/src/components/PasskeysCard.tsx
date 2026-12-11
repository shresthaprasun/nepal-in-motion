"use client";

import {
  type AuthUserSummary,
  getBrowserSupabaseClient
} from "@nepal-in-motion/auth";
import { useState } from "react";
import {
  arrayBufferToBase64Url,
  base64UrlToUint8Array,
  type PasskeyRecord
} from "../lib/webauthn";

export interface PasskeysCardProps {
  user: AuthUserSummary;
  fullName: string;
  passkeys: PasskeyRecord[];
  passkeySupported: boolean;
  busy: boolean;
  onBusyChange: (busy: boolean) => void;
  onPasskeysUpdated: () => Promise<void>;
  onPasskeyRemoved: (id: string) => void;
  onStatus: (message: string | null) => void;
  onError: (message: string | null) => void;
}

export function PasskeysCard({
  user,
  fullName,
  passkeys,
  passkeySupported,
  busy,
  onBusyChange,
  onPasskeysUpdated,
  onPasskeyRemoved,
  onStatus,
  onError
}: PasskeysCardProps) {
  const [deviceName, setDeviceName] = useState("This device");

  const handleRegisterPasskey = async () => {
    onStatus(null);
    onError(null);
    if (!passkeySupported) return;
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
        onError(challengeData.error ?? "Failed to create passkey challenge.");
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
        onError("Passkey creation was cancelled.");
        return;
      }

      const attestation =
        credential.response as AuthenticatorAttestationResponse;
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
        onError(registerData.error ?? "Failed to save passkey.");
        return;
      }
      onStatus("Passkey registered for passwordless sign-in.");
      await onPasskeysUpdated();
    } catch (err) {
      onError(
        err instanceof Error ? err.message : "Failed to register passkey."
      );
    } finally {
      onBusyChange(false);
    }
  };

  const handleRevokePasskey = async (id: string) => {
    onStatus(null);
    onError(null);
    const client = getBrowserSupabaseClient();
    if (!client) return;
    const { error } = await client.from("user_passkeys").delete().eq("id", id);
    if (error) {
      onError(error.message);
    } else {
      onPasskeyRemoved(id);
      onStatus("Passkey removed.");
    }
  };

  return (
    <section className="accounts-card">
      <h2 style={{ marginTop: 0, fontFamily: "var(--font-serif)" }}>
        Passkeys on Your Devices
      </h2>
      <p className="accounts-muted">
        Register Face ID, Touch ID, or a hardware security key for one-tap
        passwordless sign-in.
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
          onClick={() => void handleRegisterPasskey()}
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
  );
}
