import type {
  EditorCapabilityPayload,
  EntitlementPayload
} from "@nepal-in-motion/shared";

const DEV_FALLBACK_SECRET =
  "nepal-walk-dev-entitlement-secret-2026-change-in-prod";
const DEV_SUPER_ADMIN_KEY = "nepal-walk-super-admin-2026";

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

export function getEntitlementSecret(
  env?: Record<string, string | undefined>
): string {
  const fromEnv =
    env?.ENTITLEMENT_SECRET ??
    (typeof process !== "undefined" ? process.env?.ENTITLEMENT_SECRET : undefined);
  return fromEnv && fromEnv.trim().length >= 16
    ? fromEnv.trim()
    : DEV_FALLBACK_SECRET;
}

export function base64UrlEncode(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

export function base64UrlEncodeJson(value: unknown): string {
  return base64UrlEncode(textEncoder.encode(JSON.stringify(value)));
}

export function base64UrlDecode(input: string): Uint8Array | null {
  if (!/^[A-Za-z0-9\-_]+$/.test(input)) {
    return null;
  }
  const padded = input.replace(/-/g, "+").replace(/_/g, "/");
  const mod = padded.length % 4;
  if (mod === 1) {
    return null;
  }
  const normalized = mod === 0 ? padded : padded + "=".repeat(4 - mod);
  try {
    const binary = atob(normalized);
    const out = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      out[i] = binary.charCodeAt(i);
    }
    return out;
  } catch {
    return null;
  }
}

export function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  return globalThis.crypto.subtle.importKey(
    "raw",
    textEncoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

async function hmacSha256(message: string, secret: string): Promise<Uint8Array> {
  const key = await importHmacKey(secret);
  const sig = await globalThis.crypto.subtle.sign(
    "HMAC",
    key,
    textEncoder.encode(message)
  );
  return new Uint8Array(sig);
}

function bytesToHex(bytes: Uint8Array): string {
  let out = "";
  for (let i = 0; i < bytes.length; i += 1) {
    out += bytes[i].toString(16).padStart(2, "0");
  }
  return out;
}

function hexToBytes(hex: string): Uint8Array | null {
  if (!/^[0-9a-fA-F]+$/.test(hex) || hex.length % 2 !== 0) {
    return null;
  }
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i += 1) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

async function signHs256Token(
  typ: string,
  payload: unknown,
  secret: string
): Promise<string> {
  const headerB64 = base64UrlEncodeJson({ alg: "HS256", typ });
  const payloadB64 = base64UrlEncodeJson(payload);
  const signingInput = `${headerB64}.${payloadB64}`;
  const sig = await hmacSha256(signingInput, secret);
  return `${signingInput}.${base64UrlEncode(sig)}`;
}

async function verifyHs256Token<T>(
  token: string,
  secret: string,
  expectedTyp?: string
): Promise<{ valid: true; payload: T } | { valid: false; reason: string }> {
  if (!token || typeof token !== "string") {
    return { valid: false, reason: "Missing token" };
  }
  const parts = token.trim().split(".");
  if (parts.length !== 3) {
    return { valid: false, reason: "Malformed token format" };
  }
  const [headerB64, payloadB64, sigB64] = parts;
  const sigBytes = base64UrlDecode(sigB64);
  if (!sigBytes) {
    return { valid: false, reason: "Invalid signature encoding" };
  }

  // Always verify HMAC-SHA256 signature BEFORE decoding/parsing untrusted JSON
  const expectedSig = await hmacSha256(`${headerB64}.${payloadB64}`, secret);
  if (!timingSafeEqual(sigBytes, expectedSig)) {
    return { valid: false, reason: "Invalid token signature" };
  }

  const headerBytes = base64UrlDecode(headerB64);
  const payloadBytes = base64UrlDecode(payloadB64);
  if (!headerBytes || !payloadBytes) {
    return { valid: false, reason: "Invalid token payload encoding" };
  }

  try {
    const header = JSON.parse(textDecoder.decode(headerBytes)) as {
      alg?: string;
      typ?: string;
    };
    if (header.alg !== "HS256") {
      return { valid: false, reason: "Unsupported token algorithm" };
    }
    if (expectedTyp && header.typ !== expectedTyp) {
      return { valid: false, reason: "Invalid token type" };
    }
    const payload = JSON.parse(textDecoder.decode(payloadBytes)) as T;
    return { valid: true, payload };
  } catch {
    return { valid: false, reason: "Unparseable token JSON" };
  }
}

export async function signEntitlementToken(
  payload: EntitlementPayload,
  secret: string
): Promise<string> {
  return signHs256Token("NWT", payload, secret);
}

export async function verifyEntitlementToken(
  token: string,
  secret: string
): Promise<
  { valid: true; payload: EntitlementPayload } | { valid: false; reason: string }
> {
  const verified = await verifyHs256Token<EntitlementPayload>(token, secret);
  if (!verified.valid) return verified;
  const { payload } = verified;
  if (
    !payload ||
    typeof payload.siteId !== "string" ||
    !/^[a-z0-9-]{1,64}$/.test(payload.siteId) ||
    (payload.passType !== "single" && payload.passType !== "valley") ||
    typeof payload.sessionId !== "string" ||
    typeof payload.iat !== "number"
  ) {
    return { valid: false, reason: "Invalid token claims" };
  }
  return { valid: true, payload };
}

export interface SandboxSessionData {
  siteId: string;
  email?: string;
  ref?: string;
  iat: number;
}

export async function signSandboxSession(
  data: SandboxSessionData,
  secret: string
): Promise<string> {
  const payloadB64 = base64UrlEncodeJson(data);
  const sig = await hmacSha256(`sandbox:${payloadB64}`, secret);
  return `cs_demo_${payloadB64}.${base64UrlEncode(sig)}`;
}

export async function verifySandboxSession(
  sessionId: string,
  secret: string
): Promise<
  { valid: true; data: SandboxSessionData } | { valid: false; reason: string }
> {
  if (!sessionId || !sessionId.startsWith("cs_demo_")) {
    return { valid: false, reason: "Not a sandbox session ID" };
  }
  const rest = sessionId.slice("cs_demo_".length);
  const dotIdx = rest.indexOf(".");
  if (dotIdx <= 0) {
    return { valid: false, reason: "Malformed sandbox session ID" };
  }
  const payloadB64 = rest.slice(0, dotIdx);
  const sigB64 = rest.slice(dotIdx + 1);
  const sigBytes = base64UrlDecode(sigB64);
  if (!sigBytes) {
    return { valid: false, reason: "Invalid sandbox session signature encoding" };
  }
  const expectedSig = await hmacSha256(`sandbox:${payloadB64}`, secret);
  if (!timingSafeEqual(sigBytes, expectedSig)) {
    return { valid: false, reason: "Invalid sandbox session signature" };
  }
  const payloadBytes = base64UrlDecode(payloadB64);
  if (!payloadBytes) {
    return { valid: false, reason: "Invalid sandbox session payload" };
  }
  try {
    const data = JSON.parse(
      textDecoder.decode(payloadBytes)
    ) as SandboxSessionData;
    if (
      !data ||
      typeof data.siteId !== "string" ||
      !/^[a-z0-9-]+$/.test(data.siteId) ||
      typeof data.iat !== "number"
    ) {
      return { valid: false, reason: "Invalid sandbox session claims" };
    }
    return { valid: true, data };
  } catch {
    return { valid: false, reason: "Corrupt sandbox session JSON" };
  }
}

export async function verifyStripeWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
  webhookSecret: string,
  nowSec: number = Math.floor(Date.now() / 1000)
): Promise<{ valid: boolean; reason?: string }> {
  if (!signatureHeader || !webhookSecret) {
    return { valid: false, reason: "Missing Stripe signature or secret" };
  }

  const pairs = signatureHeader.split(",").map((part) => part.trim());
  let timestamp: number | null = null;
  const v1Signatures: string[] = [];

  for (const pair of pairs) {
    const eqIdx = pair.indexOf("=");
    if (eqIdx <= 0) continue;
    const key = pair.slice(0, eqIdx).trim();
    const val = pair.slice(eqIdx + 1).trim();
    if (key === "t") {
      const parsed = Number(val);
      if (Number.isFinite(parsed)) {
        timestamp = parsed;
      }
    } else if (key === "v1") {
      v1Signatures.push(val);
    }
  }

  if (timestamp === null || v1Signatures.length === 0) {
    return { valid: false, reason: "Incomplete Stripe-Signature header" };
  }

  if (Math.abs(nowSec - timestamp) > 300) {
    return { valid: false, reason: "Stripe webhook timestamp outside tolerance" };
  }

  const signedPayload = `${timestamp}.${rawBody}`;
  const expectedBytes = await hmacSha256(signedPayload, webhookSecret);
  const expectedHex = bytesToHex(expectedBytes);
  const expectedHexBytes = textEncoder.encode(expectedHex);

  for (const candidate of v1Signatures) {
    const candidateBytes = hexToBytes(candidate);
    if (candidateBytes && timingSafeEqual(candidateBytes, expectedBytes)) {
      return { valid: true };
    }
    const normalizedCandidateHex = textEncoder.encode(candidate.toLowerCase());
    if (timingSafeEqual(normalizedCandidateHex, expectedHexBytes)) {
      return { valid: true };
    }
  }

  return { valid: false, reason: "Stripe webhook signature mismatch" };
}

export function getSuperAdminKey(
  env?: Record<string, string | undefined>
): string {
  const fromEnv =
    env?.SUPER_ADMIN_KEY ??
    (typeof process !== "undefined" ? process.env?.SUPER_ADMIN_KEY : undefined);
  return fromEnv && fromEnv.trim().length >= 8
    ? fromEnv.trim()
    : DEV_SUPER_ADMIN_KEY;
}

export async function signEditorToken(
  payload: EditorCapabilityPayload,
  secret: string
): Promise<string> {
  return signHs256Token("NWE", payload, secret);
}

export async function verifyEditorToken(
  token: string,
  secret: string,
  nowSec = Math.floor(Date.now() / 1000)
): Promise<
  | { valid: true; payload: EditorCapabilityPayload }
  | { valid: false; reason: string }
> {
  const verified = await verifyHs256Token<EditorCapabilityPayload>(
    token,
    secret,
    "NWE"
  );
  if (!verified.valid) return verified;
  const { payload } = verified;
  if (
    !payload ||
    (payload.role !== "super_admin" && payload.role !== "editor") ||
    typeof payload.siteId !== "string" ||
    typeof payload.iat !== "number"
  ) {
    return { valid: false, reason: "Invalid editor payload" };
  }
  if (typeof payload.exp === "number" && nowSec > payload.exp) {
    return { valid: false, reason: "Editor token expired" };
  }
  return { valid: true, payload };
}
