import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export const PASSKEY_CHALLENGE_COOKIE = "ni_passkey_challenge";
const CHALLENGE_TTL_MS = 5 * 60 * 1000;

function resolveChallengeSecret(): string {
  return (
    process.env.PASSKEY_CHALLENGE_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    "nepal-invites-local-dev-passkey-secret"
  );
}

export interface SignedChallenge {
  challenge: string;
  expiresAt: number;
  cookieValue: string;
}

function signPayload(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

export function createSignedPasskeyChallenge(
  now = Date.now(),
  secret = resolveChallengeSecret()
): SignedChallenge {
  const challenge = randomBytes(32).toString("base64url");
  const expiresAt = now + CHALLENGE_TTL_MS;
  const payload = `${challenge}.${expiresAt}`;
  const signature = signPayload(payload, secret);
  return {
    challenge,
    expiresAt,
    cookieValue: `${payload}.${signature}`
  };
}

export function verifySignedPasskeyChallenge(
  cookieValue: string | undefined,
  now = Date.now(),
  secret = resolveChallengeSecret()
): { valid: true; challenge: string } | { valid: false; reason: string } {
  if (!cookieValue) {
    return { valid: false, reason: "Missing passkey challenge cookie." };
  }
  const parts = cookieValue.split(".");
  if (parts.length !== 3) {
    return { valid: false, reason: "Malformed passkey challenge." };
  }
  const [challenge, rawExpiresAt, signature] = parts;
  const expiresAt = Number(rawExpiresAt);
  if (!challenge || !Number.isFinite(expiresAt)) {
    return { valid: false, reason: "Invalid passkey challenge payload." };
  }
  if (now > expiresAt) {
    return { valid: false, reason: "Passkey challenge expired. Please try again." };
  }

  const expected = signPayload(`${challenge}.${rawExpiresAt}`, secret);
  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) {
    return { valid: false, reason: "Invalid passkey challenge signature." };
  }

  return { valid: true, challenge };
}
