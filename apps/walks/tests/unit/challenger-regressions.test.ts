import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import sharp from "sharp";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  geoToMapLatLng,
  haversineMeters,
  isWithinGeoBounds,
  type AmenitiesFile,
  type GeoBounds,
  type RoutesFile,
  type SiteConfig,
  type StopsFile
} from "@nepal-in-motion/shared";
import {
  signEntitlementToken,
  signSandboxSession,
  verifyEntitlementToken,
  verifySandboxSession,
  verifyStripeWebhookSignature
} from "../../server/entitlements.ts";
import {
  handleApiRequest,
  resetInMemoryStateForTests
} from "../../server/handlers.ts";
import { loadSiteBundle, SiteNotFoundError } from "../../src/lib/siteLoader.ts";

const WALK_ROOT = path.resolve(import.meta.dirname, "../..");
const PUBLIC_DIR = path.join(WALK_ROOT, "public");
const PASHUPATI_DIR = path.join(PUBLIC_DIR, "sites", "pashupati");
const NEXT_STATIC_DIR = path.join(WALK_ROOT, ".next", "static");

const TEST_ENV = {
  ENTITLEMENT_SECRET: "challenger-entitlement-secret-32-chars!!",
  STRIPE_WEBHOOK_SECRET: "whsec_challenger_secret_987654321"
};

const PASHUPATI_BOUNDS: GeoBounds = {
  north: 27.713,
  south: 27.7075,
  west: 85.346,
  east: 85.3525
};

async function computeStripeSignature(
  rawBody: string,
  timestamp: number,
  secret: string
): Promise<string> {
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

function parseWavDurationSec(buf: Buffer): {
  valid: boolean;
  durationSec: number;
} {
  if (
    buf.length < 44 ||
    buf.subarray(0, 4).toString("ascii") !== "RIFF" ||
    buf.subarray(8, 12).toString("ascii") !== "WAVE"
  ) {
    return { valid: false, durationSec: 0 };
  }
  let offset = 12;
  let byteRate = 0;
  let dataSize = 0;
  while (offset + 8 <= buf.length) {
    const chunkId = buf.toString("ascii", offset, offset + 4);
    const chunkSize = buf.readUInt32LE(offset + 4);
    const payloadOffset = offset + 8;
    if (chunkId === "fmt " && payloadOffset + 16 <= buf.length) {
      byteRate = buf.readUInt32LE(payloadOffset + 8);
    } else if (chunkId === "data") {
      dataSize = chunkSize;
      break;
    }
    offset = payloadOffset + chunkSize + (chunkSize % 2);
  }
  if (byteRate <= 0 || dataSize <= 0) {
    return { valid: false, durationSec: 0 };
  }
  return { valid: true, durationSec: dataSize / byteRate };
}

function directoryByteSize(dir: string): number {
  let total = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    total += entry.isDirectory() ? directoryByteSize(full) : fs.statSync(full).size;
  }
  return total;
}

describe("Gate 2 Challenge 1: Entitlement & Webhook Attack Probes", () => {
  beforeEach(() => {
    resetInMemoryStateForTests();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("rejects forged, malformed, and path-traversal cs_demo_ session IDs", async () => {
    const forgedB64 = Buffer.from(
      JSON.stringify({ siteId: "valley", iat: 1735000000 })
    ).toString("base64url");

    const maliciousSessionIds = [
      `cs_demo_${forgedB64}.AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA`,
      `cs_demo_${forgedB64}`,
      "cs_demo_.sig",
      "cs_demo_",
      "cs_live_1234567890",
      await signSandboxSession(
        { siteId: "../etc/passwd", iat: 1735000000 },
        TEST_ENV.ENTITLEMENT_SECRET
      )
    ];

    for (const sessionId of maliciousSessionIds) {
      const unitRes = await verifySandboxSession(
        sessionId,
        TEST_ENV.ENTITLEMENT_SECRET
      );
      expect(unitRes.valid).toBe(false);

      const apiRes = await handleApiRequest(
        new Request("https://walk.nepalinmotion.test/api/verify-session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId })
        }),
        TEST_ENV
      );
      expect(apiRes.status).toBe(400);
      expect((await apiRes.json()).valid).toBe(false);
    }
  });

  it("blocks cross-site token replay (pashupati vs boudhanath) while allowing valley pass", async () => {
    const pashupatiToken = await signEntitlementToken(
      {
        siteId: "pashupati",
        passType: "single",
        sessionId: "cs_demo_pashupati_1",
        iat: 1735000000
      },
      TEST_ENV.ENTITLEMENT_SECRET
    );
    const valleyToken = await signEntitlementToken(
      {
        siteId: "valley",
        passType: "valley",
        sessionId: "cs_demo_valley_1",
        iat: 1735000000
      },
      TEST_ENV.ENTITLEMENT_SECRET
    );

    // Cross-site replay rejected on POST and GET
    for (const targetSite of ["boudhanath", "valley", "swayambhunath"]) {
      const postRes = await handleApiRequest(
        new Request("https://walk.nepalinmotion.test/api/verify-token", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token: pashupatiToken, siteId: targetSite })
        }),
        TEST_ENV
      );
      expect(postRes.status).toBe(401);

      const getRes = await handleApiRequest(
        new Request(
          `https://walk.nepalinmotion.test/api/verify-token?token=${encodeURIComponent(pashupatiToken)}&siteId=${encodeURIComponent(targetSite)}`
        ),
        TEST_ENV
      );
      expect(getRes.status).toBe(401);
    }

    // Valley pass covers all sites
    for (const targetSite of ["pashupati", "boudhanath", "swayambhunath"]) {
      const res = await handleApiRequest(
        new Request("https://walk.nepalinmotion.test/api/verify-token", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token: valleyToken, siteId: targetSite })
        }),
        TEST_ENV
      );
      expect(res.status).toBe(200);
      expect((await res.json()).valid).toBe(true);
    }
  });

  it("rejects tampered signature bytes, truncated signatures, and alg=none attacks", async () => {
    const token = await signEntitlementToken(
      {
        siteId: "pashupati",
        passType: "single",
        sessionId: "cs_test_sig",
        iat: 1735000000
      },
      TEST_ENV.ENTITLEMENT_SECRET
    );
    const [hdr, payload, sig] = token.split(".");
    const flip = (c: string) => (c === "A" ? "B" : "A");

    const tamperedTokens = [
      `${hdr}.${payload}.${flip(sig[0])}${sig.slice(1)}`,
      `${hdr}.${payload}.${sig.slice(0, 10)}${flip(sig[10])}${sig.slice(11)}`,
      `${hdr}.${payload}.${sig.slice(0, -1)}${flip(sig[sig.length - 1])}`,
      `${hdr}.${payload}.${sig.slice(0, -4)}`,
      `${hdr}.${payload}.${sig}AAAA`,
      `${Buffer.from(JSON.stringify({ alg: "none", typ: "NWT" })).toString("base64url")}.${payload}.`,
      `${hdr}.${Buffer.from(
        JSON.stringify({
          siteId: "valley",
          passType: "valley",
          sessionId: "cs_test_sig",
          iat: 1735000000
        })
      ).toString("base64url")}.${sig}`
    ];

    for (const candidate of tamperedTokens) {
      const verified = await verifyEntitlementToken(
        candidate,
        TEST_ENV.ENTITLEMENT_SECRET
      );
      expect(verified.valid).toBe(false);

      const apiRes = await handleApiRequest(
        new Request("https://walk.nepalinmotion.test/api/verify-token", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token: candidate, siteId: "pashupati" })
        }),
        TEST_ENV
      );
      expect(apiRes.status).toBe(401);
    }
  });

  it("enforces Stripe webhook 300s timestamp tolerance and supports multi-v1 rotation", async () => {
    const rawBody = JSON.stringify({
      type: "checkout.session.completed",
      data: {
        object: {
          id: "cs_live_wh_probe",
          metadata: { siteId: "pashupati" }
        }
      }
    });
    const nowSec = Math.floor(Date.now() / 1000);

    // Stale > 300s (past and future) must fail
    const stalePast = await computeStripeSignature(
      rawBody,
      nowSec - 301,
      TEST_ENV.STRIPE_WEBHOOK_SECRET
    );
    const staleFuture = await computeStripeSignature(
      rawBody,
      nowSec + 301,
      TEST_ENV.STRIPE_WEBHOOK_SECRET
    );
    for (const header of [stalePast, staleFuture, "t=,v1=deadbeef", "t=abc,v1=deadbeef"]) {
      const check = await verifyStripeWebhookSignature(
        rawBody,
        header,
        TEST_ENV.STRIPE_WEBHOOK_SECRET,
        nowSec
      );
      expect(check.valid).toBe(false);

      const apiRes = await handleApiRequest(
        new Request("https://walk.nepalinmotion.test/api/webhook/stripe", {
          method: "POST",
          headers: { "Stripe-Signature": header },
          body: rawBody
        }),
        TEST_ENV
      );
      expect(apiRes.status).toBe(400);
    }

    // Boundary 300s passes
    const exactBoundary = await computeStripeSignature(
      rawBody,
      nowSec - 300,
      TEST_ENV.STRIPE_WEBHOOK_SECRET
    );
    expect(
      (
        await verifyStripeWebhookSignature(
          rawBody,
          exactBoundary,
          TEST_ENV.STRIPE_WEBHOOK_SECRET,
          nowSec
        )
      ).valid
    ).toBe(true);

    // Multiple v1 signatures (Stripe secret rotation): invalid old + valid new passes
    const validHeader = await computeStripeSignature(
      rawBody,
      nowSec,
      TEST_ENV.STRIPE_WEBHOOK_SECRET
    );
    const v1Part = validHeader.split(",")[1];
    const rotatedHeader = `t=${nowSec},v1=0000000000000000,${v1Part}`;
    const rotatedRes = await handleApiRequest(
      new Request("https://walk.nepalinmotion.test/api/webhook/stripe", {
        method: "POST",
        headers: { "Stripe-Signature": rotatedHeader },
        body: rawBody
      }),
      TEST_ENV
    );
    expect(rotatedRes.status).toBe(200);
  });

  it("blocks open-redirect Origin and body.origin injection on /api/checkout", async () => {
    const evilOrigins = [
      "https://evil.attacker.example",
      "//evil.attacker.example",
      "javascript:alert(1)",
      "https://walk.nepalinmotion.test.evil.com",
      "null"
    ];

    for (const evil of evilOrigins) {
      const sandboxRes = await handleApiRequest(
        new Request("https://walk.nepalinmotion.test/api/checkout", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Origin: evil
          },
          body: JSON.stringify({ siteId: "pashupati", origin: evil })
        }),
        TEST_ENV
      );
      expect(sandboxRes.status).toBe(200);
      const sandboxJson = (await sandboxRes.json()) as { checkoutUrl: string };
      expect(sandboxJson.checkoutUrl.startsWith("/pashupati?session_id=")).toBe(true);
      expect(sandboxJson.checkoutUrl).not.toContain("evil");
      expect(sandboxJson.checkoutUrl).not.toContain("javascript:");

      let capturedBody = "";
      vi.stubGlobal(
        "fetch",
        vi.fn(async (_url: RequestInfo | URL, init?: RequestInit) => {
          capturedBody = String(init?.body ?? "");
          return new Response(
            JSON.stringify({ id: "cs_test_1", url: "https://checkout.stripe.com/c/pay/cs_test_1" }),
            { status: 200, headers: { "Content-Type": "application/json" } }
          );
        })
      );
      const stripeRes = await handleApiRequest(
        new Request("https://walk.nepalinmotion.test/api/checkout", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Origin: evil
          },
          body: JSON.stringify({ siteId: "pashupati", origin: evil })
        }),
        { ...TEST_ENV, STRIPE_SECRET_KEY: "sk_test_probe" }
      );
      expect(stripeRes.status).toBe(200);
      const params = new URLSearchParams(capturedBody);
      expect(params.get("success_url")).toBe(
        "https://walk.nepalinmotion.test/pashupati?session_id={CHECKOUT_SESSION_ID}"
      );
      expect(params.get("cancel_url")).toBe(
        "https://walk.nepalinmotion.test/pashupati?checkout=cancelled"
      );
      vi.unstubAllGlobals();
    }
  });

  it("rejects path traversal and invalid siteId values across API endpoints and siteLoader", async () => {
    const badSiteIds = [
      "../etc/passwd",
      "..%2Fetc%2Fpasswd",
      "pashupati/../../etc",
      "pashupati\0",
      "Pashupati",
      ""
    ];

    for (const badId of badSiteIds) {
      const checkoutRes = await handleApiRequest(
        new Request("https://walk.nepalinmotion.test/api/checkout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ siteId: badId })
        }),
        TEST_ENV
      );
      expect(checkoutRes.status).toBe(400);

      const voteRes = await handleApiRequest(
        new Request("https://walk.nepalinmotion.test/api/vote", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ siteId: badId })
        }),
        TEST_ENV
      );
      expect(voteRes.status).toBe(400);

      const eventRes = await handleApiRequest(
        new Request("https://walk.nepalinmotion.test/api/event", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ event: "map_view", siteId: badId })
        }),
        TEST_ENV
      );
      expect(eventRes.status).toBe(400);

      if (!badId.includes("Pashupati")) {
        await expect(loadSiteBundle(badId)).rejects.toBeInstanceOf(
          SiteNotFoundError
        );
      }
    }
  });

  it("strips PII fields and email-like ref/stopId values from /api/event logs", async () => {
    const infoSpy = vi.spyOn(console, "info").mockImplementation(() => {});
    const res = await handleApiRequest(
      new Request("https://walk.nepalinmotion.test/api/event", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          event: "paywall_open",
          siteId: "pashupati",
          stopId: "user@evil.com",
          ref: "pii.leak@example.org",
          email: "hidden@example.com",
          phone: "+977-9800000000",
          name: "Prasun"
        })
      }),
      TEST_ENV
    );
    expect(res.status).toBe(202);
    expect(infoSpy).toHaveBeenCalledTimes(1);
    const logged = String(infoSpy.mock.calls[0][0]);
    expect(logged).not.toContain("hidden@example.com");
    expect(logged).not.toContain("user@evil.com");
    expect(logged).not.toContain("pii.leak@example.org");
    expect(logged).not.toContain("9800000000");
    expect(logged).not.toContain("Prasun");
    infoSpy.mockRestore();
  });
});

describe("Gate 2 Challenge 2: Asset, Coordinate & Bundle Integrity Probes", () => {
  it("verifies all 85 tiles in tiles-manifest.json exist and are valid 256x256 WebP images", async () => {
    const manifest = JSON.parse(
      fs.readFileSync(path.join(PASHUPATI_DIR, "tiles-manifest.json"), "utf8")
    ) as {
      tiles: Array<{ z: number; x: number; y: number; url: string; bytes: number }>;
    };

    expect(manifest.tiles).toHaveLength(85);
    for (const tile of manifest.tiles) {
      const tilePath = path.join(PUBLIC_DIR, tile.url.replace(/^\/+/, ""));
      expect(fs.existsSync(tilePath), `Missing tile ${tile.url}`).toBe(true);
      const stat = fs.statSync(tilePath);
      expect(stat.size).toBe(tile.bytes);
      const meta = await sharp(tilePath).metadata();
      expect(meta.format).toBe("webp");
      expect(meta.width).toBe(256);
      expect(meta.height).toBe(256);
    }
  });

  it("verifies all 12 audio files have valid RIFF/WAVE headers and durationSec matches within +/-1s", () => {
    const stopsFile = JSON.parse(
      fs.readFileSync(path.join(PASHUPATI_DIR, "stops.json"), "utf8")
    ) as StopsFile;

    expect(stopsFile.stops).toHaveLength(12);
    for (const stop of stopsFile.stops) {
      const audioPath = path.join(PUBLIC_DIR, stop.audioUrl.replace(/^\/+/, ""));
      expect(fs.existsSync(audioPath), `Missing audio ${stop.audioUrl}`).toBe(true);
      const buf = fs.readFileSync(audioPath);
      const wav = parseWavDurationSec(buf);
      expect(wav.valid, `Invalid WAV header for ${stop.id}`).toBe(true);
      expect(Math.abs(wav.durationSec - stop.durationSec)).toBeLessThanOrEqual(1);
    }
  });

  it("verifies every stop, amenity, route waypoint, defaultCenter, and restrictedZone lies inside geoBounds", () => {
    const config = JSON.parse(
      fs.readFileSync(path.join(PASHUPATI_DIR, "site.config.json"), "utf8")
    ) as SiteConfig;
    const stopsFile = JSON.parse(
      fs.readFileSync(path.join(PASHUPATI_DIR, "stops.json"), "utf8")
    ) as StopsFile;
    const routesFile = JSON.parse(
      fs.readFileSync(path.join(PASHUPATI_DIR, "routes.json"), "utf8")
    ) as RoutesFile;
    const amenitiesFile = JSON.parse(
      fs.readFileSync(path.join(PASHUPATI_DIR, "amenities.json"), "utf8")
    ) as AmenitiesFile;

    expect(isWithinGeoBounds(config.defaultCenter, config.geoBounds)).toBe(true);
    for (const zone of config.restrictedZones) {
      for (const pt of zone.polygon) {
        expect(isWithinGeoBounds(pt, config.geoBounds)).toBe(true);
      }
    }
    for (const stop of stopsFile.stops) {
      expect(isWithinGeoBounds(stop.coords, config.geoBounds)).toBe(true);
    }
    for (const amenity of amenitiesFile.amenities) {
      expect(isWithinGeoBounds(amenity.coords, config.geoBounds)).toBe(true);
    }
    for (const route of Object.values(routesFile.routes)) {
      for (const pt of route.pathCoords) {
        expect(isWithinGeoBounds(pt, config.geoBounds)).toBe(true);
      }
    }
  });

  it("verifies both Pashupati data pack and Next.js client static bundle are under 15 MB", () => {
    const pashupatiBytes = directoryByteSize(PASHUPATI_DIR);
    const nextStaticBytes = fs.existsSync(NEXT_STATIC_DIR)
      ? directoryByteSize(NEXT_STATIC_DIR)
      : 0;
    expect(pashupatiBytes).toBeLessThan(15 * 1024 * 1024);
    expect(pashupatiBytes + nextStaticBytes).toBeLessThan(15 * 1024 * 1024);
  });
});

describe("Gate 2 Challenge 3: Service Worker Range 206 & Navigation Probes (public/sw.js)", () => {
  function createSwHarness() {
    const swCode = fs.readFileSync(path.join(PUBLIC_DIR, "sw.js"), "utf8");
    const listeners: Record<string, (event: unknown) => void> = {};
    const cacheMap = new Map<string, Map<string, Response>>();

    const openCache = (name: string) => {
      if (!cacheMap.has(name)) cacheMap.set(name, new Map());
      const store = cacheMap.get(name)!;
      return {
        put: async (req: RequestInfo | URL, res: Response) => {
          const key =
            typeof req === "string"
              ? req
              : req instanceof URL
                ? req.href
                : req.url;
          store.set(key, res);
        },
        match: async (req: RequestInfo | URL) => {
          const k =
            typeof req === "string"
              ? req
              : req instanceof URL
                ? req.href
                : req.url;
          const found = store.get(k);
          return found ? found.clone() : undefined;
        }
      };
    };

    const sandbox = {
      self: {
        location: { origin: "https://walk.nepalinmotion.test" },
        addEventListener: (type: string, fn: (event: unknown) => void) => {
          listeners[type] = fn;
        },
        skipWaiting: async () => {},
        clients: { claim: async () => {} }
      },
      caches: {
        open: async (name: string) => openCache(name),
        keys: async () => Array.from(cacheMap.keys()),
        delete: async (name: string) => cacheMap.delete(name)
      },
      fetch: async () => {
        throw new Error("Simulated offline network");
      },
      URL,
      Request,
      Response,
      Headers,
      Promise,
      Number,
      Math,
      JSON,
      Array,
      Set
    };

    vm.runInNewContext(swCode, sandbox);

    const dispatchFetch = (req: {
      method?: string;
      mode?: string;
      url: string;
      headers?: Record<string, string>;
    }): Promise<Response> | null => {
      let respondedWith: Promise<Response> | null = null;
      listeners.fetch({
        request: {
          method: req.method ?? "GET",
          mode: req.mode ?? "cors",
          url: req.url,
          headers: new Headers(req.headers ?? {})
        },
        respondWith: (p: Promise<Response>) => {
          respondedWith = p;
        }
      });
      return respondedWith;
    };

    return { sandbox, openCache, dispatchFetch };
  }

  it("handles Range 206 byte slicing, out-of-bounds 416, query strings, and /api/ navigation exclusion", async () => {
    const { openCache, dispatchFetch } = createSwHarness();
    const shell = openCache("nepal-walk-shell-v1");
    await shell.put(
      "/index.html",
      new Response("<html>SPA-SHELL</html>", {
        status: 200,
        headers: { "Content-Type": "text/html" }
      })
    );

    const offline = openCache("nepal-walk-offline-v1");
    const audioBytes = new Uint8Array(4096);
    for (let i = 0; i < audioBytes.length; i += 1) {
      audioBytes[i] = i % 256;
    }
    await offline.put(
      "/sites/pashupati/audio/01-west-gate.wav",
      new Response(audioBytes, {
        status: 200,
        headers: { "Content-Type": "audio/wav" }
      })
    );
    await offline.put(
      "/sites/pashupati/stops.json",
      new Response(JSON.stringify({ siteId: "pashupati" }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      })
    );

    // 1. /api/health navigation must NOT be intercepted or return index.html
    const apiNav = dispatchFetch({
      mode: "navigate",
      url: "https://walk.nepalinmotion.test/api/health"
    });
    expect(apiNav).toBeNull();

    // 2. SPA offline navigation returns /index.html
    const spaNavPromise = dispatchFetch({
      mode: "navigate",
      url: "https://walk.nepalinmotion.test/pashupati"
    });
    expect(spaNavPromise).not.toBeNull();
    const spaNavRes = await spaNavPromise!;
    expect(spaNavRes.status).toBe(200);
    expect(await spaNavRes.text()).toContain("SPA-SHELL");

    // 3. Valid Range 206 byte slicing + suffix range
    const r206 = await dispatchFetch({
      url: "https://walk.nepalinmotion.test/sites/pashupati/audio/01-west-gate.wav",
      headers: { Range: "bytes=100-199" }
    })!;
    expect(r206.status).toBe(206);
    expect(r206.headers.get("Content-Range")).toBe("bytes 100-199/4096");
    expect(r206.headers.get("Content-Length")).toBe("100");
    const slice = new Uint8Array(await r206.arrayBuffer());
    expect(slice[0]).toBe(100);
    expect(slice[99]).toBe(199);

    const rSuffix = await dispatchFetch({
      url: "https://walk.nepalinmotion.test/sites/pashupati/audio/01-west-gate.wav",
      headers: { Range: "bytes=-64" }
    })!;
    expect(rSuffix.status).toBe(206);
    expect(rSuffix.headers.get("Content-Range")).toBe("bytes 4032-4095/4096");

    // 4. Out-of-bounds / inverted / invalid Range headers -> 416
    for (const badRange of [
      "bytes=99999999-",
      "bytes=500-100",
      "bytes=invalid",
      "bytes=-0"
    ]) {
      const r416 = await dispatchFetch({
        url: "https://walk.nepalinmotion.test/sites/pashupati/audio/01-west-gate.wav",
        headers: { Range: badRange }
      })!;
      expect(r416.status, `Expected 416 for ${badRange}`).toBe(416);
      expect(r416.headers.get("Content-Range")).toBe("bytes */4096");
    }

    // 5. Query-string cache match on /sites/pashupati/stops.json?v=1
    const qsRes = await dispatchFetch({
      url: "https://walk.nepalinmotion.test/sites/pashupati/stops.json?v=1"
    })!;
    expect(qsRes.status).toBe(200);
    expect(await qsRes.json()).toEqual({ siteId: "pashupati" });
  });

  it("REGRESSION: rejects empty Range: bytes=- with 416 per RFC 9110", async () => {
    const { openCache, dispatchFetch } = createSwHarness();
    const offline = openCache("nepal-walk-offline-v1");
    await offline.put(
      "/sites/pashupati/audio/01-west-gate.wav",
      new Response(new Uint8Array(1024), {
        status: 200,
        headers: { "Content-Type": "audio/wav" }
      })
    );

    const res = await dispatchFetch({
      url: "https://walk.nepalinmotion.test/sites/pashupati/audio/01-west-gate.wav",
      headers: { Range: "bytes=-" }
    })!;
    expect(res.status).toBe(416);
  });

  it("REGRESSION: matches percent-encoded /sites/pashupati/... paths against offline cache", async () => {
    const { openCache, dispatchFetch } = createSwHarness();
    const offline = openCache("nepal-walk-offline-v1");
    await offline.put(
      "/sites/pashupati/stops.json",
      new Response(JSON.stringify({ siteId: "pashupati" }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      })
    );

    const encodedRes = await dispatchFetch({
      url: "https://walk.nepalinmotion.test/sites/%70ashupati/stops.json"
    })!;
    expect(encodedRes.status).toBe(200);
    expect(await encodedRes.json()).toEqual({ siteId: "pashupati" });
  });
});

describe("Gate 2 Challenge 4: Geo Projection & Route Boundary Probes", () => {
  it("projects all four corners accurately without -0 sign artifacts", () => {
    const nw = geoToMapLatLng([PASHUPATI_BOUNDS.north, PASHUPATI_BOUNDS.west], PASHUPATI_BOUNDS);
    expect(nw).toEqual([0, 0]);
    expect(Object.is(nw[0], -0)).toBe(false);
    expect(Object.is(nw[1], -0)).toBe(false);

    expect(
      geoToMapLatLng([PASHUPATI_BOUNDS.south, PASHUPATI_BOUNDS.east], PASHUPATI_BOUNDS)
    ).toEqual([-256, 256]);
    expect(
      geoToMapLatLng([PASHUPATI_BOUNDS.north, PASHUPATI_BOUNDS.east], PASHUPATI_BOUNDS)
    ).toEqual([0, 256]);
    expect(
      geoToMapLatLng([PASHUPATI_BOUNDS.south, PASHUPATI_BOUNDS.west], PASHUPATI_BOUNDS)
    ).toEqual([-256, 0]);
    expect(
      geoToMapLatLng([PASHUPATI_BOUNDS.south, PASHUPATI_BOUNDS.east], PASHUPATI_BOUNDS, 512)
    ).toEqual([-512, 512]);
  });

  it("throws RangeError on inverted or zero-span GeoBounds and rejects NaN/Infinity coordinates", () => {
    expect(() =>
      geoToMapLatLng([27.7, 85.34], { north: 27.7, south: 27.71, west: 85.34, east: 85.35 })
    ).toThrow(RangeError);
    expect(() =>
      geoToMapLatLng([27.7, 85.34], { north: 27.71, south: 27.71, west: 85.34, east: 85.35 })
    ).toThrow(RangeError);
    expect(() =>
      geoToMapLatLng([27.7, 85.34], { north: 27.71, south: 27.7, west: 85.35, east: 85.34 })
    ).toThrow(RangeError);

    expect(isWithinGeoBounds([Number.NaN, 85.349], PASHUPATI_BOUNDS)).toBe(false);
    expect(isWithinGeoBounds([27.71, Number.NaN], PASHUPATI_BOUNDS)).toBe(false);
    expect(isWithinGeoBounds([Number.POSITIVE_INFINITY, 85.349], PASHUPATI_BOUNDS)).toBe(false);
    expect(isWithinGeoBounds([27.71, Number.NEGATIVE_INFINITY], PASHUPATI_BOUNDS)).toBe(false);
    expect(haversineMeters([27.7104, 85.3474], [27.7104, 85.3474])).toBe(0);
  });

  it("REGRESSION: throws RangeError when GeoBounds contains NaN or Infinity", () => {
    expect(() =>
      geoToMapLatLng([27.705, 85.345], {
        north: Number.NaN,
        south: 27.7,
        west: 85.34,
        east: 85.35
      })
    ).toThrow(RangeError);

    expect(() =>
      geoToMapLatLng([27.705, 85.345], {
        north: Number.POSITIVE_INFINITY,
        south: 27.7,
        west: 85.34,
        east: 85.35
      })
    ).toThrow(RangeError);
  });
});
