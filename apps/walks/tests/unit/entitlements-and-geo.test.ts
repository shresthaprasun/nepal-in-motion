import { describe, expect, it } from "vitest";
import {
  geoToMapLatLng,
  haversineMeters,
  isWithinGeoBounds,
  type EntitlementPayload,
  type GeoBounds
} from "@nepal-in-motion/shared";
import {
  getEntitlementSecret,
  signEntitlementToken,
  signSandboxSession,
  verifyEntitlementToken,
  verifySandboxSession,
  verifyStripeWebhookSignature
} from "../../server/entitlements.ts";
import { buildOpenEditUrl, canEditSite } from "../../src/lib/editorAuth.ts";

const TEST_SECRET = "test-entitlement-secret-32-bytes-minimum!";

const PASHUPATI_BOUNDS: GeoBounds = {
  north: 27.713,
  south: 27.7075,
  west: 85.346,
  east: 85.3525
};

describe("server/entitlements HMAC-SHA256 tokens", () => {
  it("signs and verifies a valid single-site entitlement token", async () => {
    const payload: EntitlementPayload = {
      siteId: "pashupati",
      passType: "single",
      sessionId: "cs_demo_abc123",
      email: "traveler@example.com",
      ref: "hotel-thamel",
      iat: 1735000000
    };

    const token = await signEntitlementToken(payload, TEST_SECRET);
    expect(token.split(".")).toHaveLength(3);

    const verified = await verifyEntitlementToken(token, TEST_SECRET);
    expect(verified.valid).toBe(true);
    if (verified.valid) {
      expect(verified.payload).toEqual(payload);
    }
  });

  it("rejects tampered signature or tampered payload", async () => {
    const token = await signEntitlementToken(
      {
        siteId: "pashupati",
        passType: "single",
        sessionId: "cs_test_1",
        iat: 1735000000
      },
      TEST_SECRET
    );

    const [headerB64, payloadB64, sigB64] = token.split(".");
    const flippedChar = sigB64[0] === "A" ? "B" : "A";
    const tamperedSigToken = `${headerB64}.${payloadB64}.${flippedChar}${sigB64.slice(1)}`;
    const sigRes = await verifyEntitlementToken(tamperedSigToken, TEST_SECRET);
    expect(sigRes.valid).toBe(false);

    const forgedPayloadB64 = Buffer.from(
      JSON.stringify({
        siteId: "valley",
        passType: "valley",
        sessionId: "cs_test_1",
        iat: 1735000000
      })
    ).toString("base64url");
    const tamperedPayloadToken = `${headerB64}.${forgedPayloadB64}.${sigB64}`;
    const payloadRes = await verifyEntitlementToken(tamperedPayloadToken, TEST_SECRET);
    expect(payloadRes.valid).toBe(false);
  });

  it("rejects tokens signed with a different secret and malformed tokens", async () => {
    const token = await signEntitlementToken(
      {
        siteId: "pashupati",
        passType: "single",
        sessionId: "cs_test_2",
        iat: 1735000000
      },
      TEST_SECRET
    );

    const wrongSecret = await verifyEntitlementToken(token, "wrong-secret-value-123456");
    expect(wrongSecret.valid).toBe(false);

    const malformed = await verifyEntitlementToken("not.a.valid.jwt.token", TEST_SECRET);
    expect(malformed.valid).toBe(false);

    const empty = await verifyEntitlementToken("", TEST_SECRET);
    expect(empty.valid).toBe(false);
  });

  it("signs and verifies sandbox sessions and rejects forged sandbox session IDs", async () => {
    const sessionId = await signSandboxSession(
      {
        siteId: "pashupati",
        email: "walk@nepal.test",
        ref: "guide-partner",
        iat: 1735000000
      },
      TEST_SECRET
    );
    expect(sessionId.startsWith("cs_demo_")).toBe(true);

    const verified = await verifySandboxSession(sessionId, TEST_SECRET);
    expect(verified.valid).toBe(true);
    if (verified.valid) {
      expect(verified.data.siteId).toBe("pashupati");
      expect(verified.data.ref).toBe("guide-partner");
      expect(verified.data.email).toBe("walk@nepal.test");
    }

    const forged = await verifySandboxSession("cs_demo_eyJzaXRlSWQiOiJwYXNodXBhdGkifQ.forged", TEST_SECRET);
    expect(forged.valid).toBe(false);

    const wrongPrefix = await verifySandboxSession("cs_live_12345", TEST_SECRET);
    expect(wrongPrefix.valid).toBe(false);
  });

  it("resolves ENTITLEMENT_SECRET from env when >= 16 chars or falls back cleanly", () => {
    expect(getEntitlementSecret({ ENTITLEMENT_SECRET: "short" })).not.toBe("short");
    expect(getEntitlementSecret({ ENTITLEMENT_SECRET: "custom-secret-123456" })).toBe(
      "custom-secret-123456"
    );
  });
});

describe("server/entitlements Stripe webhook signature verification", () => {
  async function computeStripeSig(rawBody: string, timestamp: number, secret: string): Promise<string> {
    const encoder = new TextEncoder();
    const key = await globalThis.crypto.subtle.importKey(
      "raw",
      encoder.encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"]
    );
    const sig = await globalThis.crypto.subtle.sign(
      "HMAC",
      key,
      encoder.encode(`${timestamp}.${rawBody}`)
    );
    const hex = Array.from(new Uint8Array(sig))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
    return `t=${timestamp},v1=${hex}`;
  }

  it("accepts a valid Stripe-Signature within 300s tolerance", async () => {
    const rawBody = JSON.stringify({ id: "evt_1", type: "checkout.session.completed" });
    const now = 1735001000;
    const webhookSecret = "whsec_test_1234567890";
    const header = await computeStripeSig(rawBody, now - 60, webhookSecret);

    const res = await verifyStripeWebhookSignature(rawBody, header, webhookSecret, now);
    expect(res.valid).toBe(true);
  });

  it("rejects stale timestamps (> 300s) and tampered body/signature", async () => {
    const rawBody = JSON.stringify({ id: "evt_2", type: "checkout.session.completed" });
    const now = 1735001000;
    const webhookSecret = "whsec_test_1234567890";

    const staleHeader = await computeStripeSig(rawBody, now - 301, webhookSecret);
    const staleRes = await verifyStripeWebhookSignature(rawBody, staleHeader, webhookSecret, now);
    expect(staleRes.valid).toBe(false);
    expect(staleRes.reason).toContain("tolerance");

    const futureStaleHeader = await computeStripeSig(rawBody, now + 301, webhookSecret);
    const futureStaleRes = await verifyStripeWebhookSignature(rawBody, futureStaleHeader, webhookSecret, now);
    expect(futureStaleRes.valid).toBe(false);

    const validHeader = await computeStripeSig(rawBody, now, webhookSecret);
    const tamperedBodyRes = await verifyStripeWebhookSignature(
      rawBody + " ",
      validHeader,
      webhookSecret,
      now
    );
    expect(tamperedBodyRes.valid).toBe(false);
  });
});

describe("@nepal-in-motion/shared geo bounds & CRS.Simple projection", () => {
  it("projects corners and center accurately to CRS.Simple [0,0]..[-mapSize,mapSize]", () => {
    expect(geoToMapLatLng([PASHUPATI_BOUNDS.north, PASHUPATI_BOUNDS.west], PASHUPATI_BOUNDS)).toEqual([
      0, 0
    ]);
    expect(geoToMapLatLng([PASHUPATI_BOUNDS.south, PASHUPATI_BOUNDS.east], PASHUPATI_BOUNDS)).toEqual([
      -256, 256
    ]);
    const centerLat = (PASHUPATI_BOUNDS.north + PASHUPATI_BOUNDS.south) / 2;
    const centerLng = (PASHUPATI_BOUNDS.west + PASHUPATI_BOUNDS.east) / 2;
    const [mLat, mLng] = geoToMapLatLng([centerLat, centerLng], PASHUPATI_BOUNDS);
    expect(mLat).toBeCloseTo(-128, 6);
    expect(mLng).toBeCloseTo(128, 6);
  });

  it("validates geo bounds inclusively and rejects out-of-bounds or NaN coordinates", () => {
    expect(isWithinGeoBounds([27.7104, 85.3474], PASHUPATI_BOUNDS)).toBe(true);
    expect(isWithinGeoBounds([PASHUPATI_BOUNDS.north, PASHUPATI_BOUNDS.west], PASHUPATI_BOUNDS)).toBe(
      true
    );
    expect(isWithinGeoBounds([27.715, 85.349], PASHUPATI_BOUNDS)).toBe(false);
    expect(isWithinGeoBounds([27.71, 85.34], PASHUPATI_BOUNDS)).toBe(false);
    expect(isWithinGeoBounds([Number.NaN, 85.349], PASHUPATI_BOUNDS)).toBe(false);
  });

  it("computes realistic Haversine meters inside Pashupatinath", () => {
    const westGate: [number, number] = [27.7104, 85.3474];
    const kailashHill: [number, number] = [27.7117, 85.3484];
    const dist = haversineMeters(westGate, kailashHill);
    expect(dist).toBeGreaterThan(150);
    expect(dist).toBeLessThan(220);
  });
});

describe("open editor access without authorization", () => {
  it("allows editing any site without a stored capability and builds open edit URLs", () => {
    expect(canEditSite(null, "pashupati")).toBe(true);
    expect(canEditSite(null, "custom-site")).toBe(true);
    expect(buildOpenEditUrl("pashupati", "https://walk.nepalinmotion.test")).toBe(
      "https://walk.nepalinmotion.test/pashupati?edit=1"
    );
    expect(buildOpenEditUrl("*", "https://walk.nepalinmotion.test")).toBe(
      "https://walk.nepalinmotion.test/pashupati?edit=1"
    );
  });
});
