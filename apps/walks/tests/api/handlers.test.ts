import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  handleApiRequest,
  resetInMemoryStateForTests
} from "../../server/handlers.ts";

const TEST_ENV = {
  ENTITLEMENT_SECRET: "api-test-entitlement-secret-32-chars",
  STRIPE_WEBHOOK_SECRET: "whsec_api_test_secret_12345"
};

async function signWebhook(rawBody: string, timestamp: number, secret: string): Promise<string> {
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

describe("server/handlers API integration", () => {
  beforeEach(() => {
    resetInMemoryStateForTests();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("GET /api/health reports mode=sandbox without STRIPE_SECRET_KEY and mode=stripe with key", async () => {
    const sandboxRes = await handleApiRequest(
      new Request("https://walk.nepalinmotion.test/api/health"),
      TEST_ENV
    );
    expect(sandboxRes.status).toBe(200);
    expect(await sandboxRes.json()).toEqual({ ok: true, mode: "sandbox" });

    const liveRes = await handleApiRequest(
      new Request("https://walk.nepalinmotion.test/api/health"),
      { ...TEST_ENV, STRIPE_SECRET_KEY: "sk_test_12345" }
    );
    expect(liveRes.status).toBe(200);
    expect(await liveRes.json()).toEqual({ ok: true, mode: "stripe" });
  });

  it("POST /api/checkout derives safe origin (never client-supplied body.origin) and verifies sandbox session", async () => {
    const checkoutRes = await handleApiRequest(
      new Request("https://walk.nepalinmotion.test/api/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: "https://evil.attacker.example"
        },
        body: JSON.stringify({
          siteId: "pashupati",
          email: "visitor@example.com",
          ref: "hotel-thamel",
          origin: "https://evil.attacker.example"
        })
      }),
      TEST_ENV
    );
    expect(checkoutRes.status).toBe(200);
    const checkoutJson = (await checkoutRes.json()) as {
      mode: string;
      sessionId: string;
      checkoutUrl: string;
    };
    expect(checkoutJson.mode).toBe("sandbox");
    expect(checkoutJson.sessionId.startsWith("cs_demo_")).toBe(true);
    expect(checkoutJson.checkoutUrl.startsWith("/pashupati?session_id=")).toBe(true);
    expect(checkoutJson.checkoutUrl).not.toContain("evil.attacker.example");

    // Verify Stripe live mode also ignores spoofed origin/body.origin when constructing success_url
    const capturedFormBodies: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: RequestInfo | URL, init?: RequestInit) => {
        capturedFormBodies.push(String(init?.body ?? ""));
        return new Response(
          JSON.stringify({ id: "cs_test_live123", url: "https://checkout.stripe.com/pay/cs_test_live123" }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      })
    );
    const liveCheckoutRes = await handleApiRequest(
      new Request("https://walk.nepalinmotion.test/api/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: "https://evil.attacker.example"
        },
        body: JSON.stringify({
          siteId: "pashupati",
          ref: "hotel-thamel",
          origin: "https://evil.attacker.example"
        })
      }),
      { ...TEST_ENV, STRIPE_SECRET_KEY: "sk_test_12345" }
    );
    expect(liveCheckoutRes.status).toBe(200);
    expect(capturedFormBodies[0]).toContain(
      encodeURIComponent("https://walk.nepalinmotion.test/pashupati?session_id={CHECKOUT_SESSION_ID}")
    );
    expect(capturedFormBodies[0]).not.toContain("evil.attacker.example");
    vi.unstubAllGlobals();

    // Verify sandbox session rejects client-supplied siteId override and derives from signed session
    const verifyRes = await handleApiRequest(
      new Request("https://walk.nepalinmotion.test/api/verify-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: checkoutJson.sessionId,
          siteId: "valley",
          ref: "spoofed-ref"
        })
      }),
      TEST_ENV
    );
    expect(verifyRes.status).toBe(200);
    const verifyJson = (await verifyRes.json()) as {
      valid: boolean;
      token: string;
      magicLink: string;
      payload: { siteId: string; passType: string; ref?: string; email?: string };
    };
    expect(verifyJson.valid).toBe(true);
    expect(verifyJson.payload.siteId).toBe("pashupati");
    expect(verifyJson.payload.passType).toBe("single");
    expect(verifyJson.payload.ref).toBe("hotel-thamel");
    expect(verifyJson.payload.email).toBe("visitor@example.com");
    expect(verifyJson.magicLink).toContain("/pashupati?token=");

    // Reject forged sessionId
    const forgedRes = await handleApiRequest(
      new Request("https://walk.nepalinmotion.test/api/verify-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: "cs_demo_forged.sig" })
      }),
      TEST_ENV
    );
    expect(forgedRes.status).toBe(400);
    expect((await forgedRes.json()).valid).toBe(false);
  });

  it("POST/GET /api/verify-token validates tokens, enforces siteId scope, and allows valley pass", async () => {
    const checkout = await handleApiRequest(
      new Request("https://walk.nepalinmotion.test/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ siteId: "pashupati" })
      }),
      TEST_ENV
    );
    const { sessionId } = (await checkout.json()) as { sessionId: string };
    const verifySess = await handleApiRequest(
      new Request("https://walk.nepalinmotion.test/api/verify-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId })
      }),
      TEST_ENV
    );
    const { token } = (await verifySess.json()) as { token: string };

    // Valid for pashupati via POST and GET
    const postOk = await handleApiRequest(
      new Request("https://walk.nepalinmotion.test/api/verify-token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, siteId: "pashupati" })
      }),
      TEST_ENV
    );
    expect(postOk.status).toBe(200);
    expect((await postOk.json()).valid).toBe(true);

    const getOk = await handleApiRequest(
      new Request(
        `https://walk.nepalinmotion.test/api/verify-token?token=${encodeURIComponent(token)}&siteId=pashupati`
      ),
      TEST_ENV
    );
    expect(getOk.status).toBe(200);

    // Rejected for wrong site
    const wrongSite = await handleApiRequest(
      new Request("https://walk.nepalinmotion.test/api/verify-token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, siteId: "boudhanath" })
      }),
      TEST_ENV
    );
    expect(wrongSite.status).toBe(401);

    // Valley pass works for any site
    const valleyCheckout = await handleApiRequest(
      new Request("https://walk.nepalinmotion.test/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ siteId: "valley" })
      }),
      TEST_ENV
    );
    const valleySession = (await valleyCheckout.json()) as { sessionId: string };
    const valleyVerify = await handleApiRequest(
      new Request("https://walk.nepalinmotion.test/api/verify-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: valleySession.sessionId })
      }),
      TEST_ENV
    );
    const { token: valleyToken } = (await valleyVerify.json()) as { token: string };
    const valleyForBoudha = await handleApiRequest(
      new Request("https://walk.nepalinmotion.test/api/verify-token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: valleyToken, siteId: "boudhanath" })
      }),
      TEST_ENV
    );
    expect(valleyForBoudha.status).toBe(200);
  });

  it("POST /api/webhook/stripe validates Stripe-Signature and issues magic link on checkout.session.completed", async () => {
    const rawBody = JSON.stringify({
      type: "checkout.session.completed",
      data: {
        object: {
          id: "cs_live_webhook_1",
          metadata: { siteId: "pashupati", ref: "hotel-yak" },
          customer_details: { email: "guest@example.com" }
        }
      }
    });
    const nowSec = Math.floor(Date.now() / 1000);
    const sig = await signWebhook(rawBody, nowSec, TEST_ENV.STRIPE_WEBHOOK_SECRET);

    const okRes = await handleApiRequest(
      new Request("https://walk.nepalinmotion.test/api/webhook/stripe", {
        method: "POST",
        headers: { "Stripe-Signature": sig },
        body: rawBody
      }),
      TEST_ENV
    );
    expect(okRes.status).toBe(200);
    const okJson = (await okRes.json()) as { received: boolean; magicLink?: string };
    expect(okJson.received).toBe(true);
    expect(okJson.magicLink).toContain("/pashupati?token=");

    const badSigRes = await handleApiRequest(
      new Request("https://walk.nepalinmotion.test/api/webhook/stripe", {
        method: "POST",
        headers: { "Stripe-Signature": `t=${nowSec},v1=deadbeef` },
        body: rawBody
      }),
      TEST_ENV
    );
    expect(badSigRes.status).toBe(400);
  });

  it("GET /api/votes and POST /api/vote return seeded counts and increment votes", async () => {
    const initialRes = await handleApiRequest(
      new Request("https://walk.nepalinmotion.test/api/votes"),
      TEST_ENV
    );
    expect(initialRes.status).toBe(200);
    const initial = (await initialRes.json()) as { counts: Record<string, number> };
    expect(initial.counts.boudhanath).toBe(142);

    const voteRes = await handleApiRequest(
      new Request("https://walk.nepalinmotion.test/api/vote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ siteId: "boudhanath" })
      }),
      TEST_ENV
    );
    expect(voteRes.status).toBe(200);
    expect(await voteRes.json()).toEqual({
      siteId: "boudhanath",
      votes: 143,
      recorded: true
    });

    const invalidVote = await handleApiRequest(
      new Request("https://walk.nepalinmotion.test/api/vote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ siteId: "../bad" })
      }),
      TEST_ENV
    );
    expect(invalidVote.status).toBe(400);
  });

  it("POST /api/event validates event allowlist and excludes PII from logs", async () => {
    const infoSpy = vi.spyOn(console, "info").mockImplementation(() => {});

    const okRes = await handleApiRequest(
      new Request("https://walk.nepalinmotion.test/api/event", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          event: "stop_play",
          siteId: "pashupati",
          stopId: "stop-01",
          ref: "hotel-thamel",
          email: "secret-pii@example.com"
        })
      }),
      TEST_ENV
    );
    expect(okRes.status).toBe(202);
    expect(await okRes.json()).toEqual({ recorded: true });
    expect(infoSpy).toHaveBeenCalledTimes(1);
    const logged = String(infoSpy.mock.calls[0][0]);
    expect(logged).toContain("stop_play");
    expect(logged).not.toContain("secret-pii@example.com");

    infoSpy.mockRestore();

    const badEvent = await handleApiRequest(
      new Request("https://walk.nepalinmotion.test/api/event", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ event: "arbitrary_event", siteId: "pashupati" })
      }),
      TEST_ENV
    );
    expect(badEvent.status).toBe(400);
  });

  it("POST /api/editor-link and GET /api/verify-editor-token allow editing for anyone without authorization", async () => {
    const linkRes = await handleApiRequest(
      new Request("https://walk.nepalinmotion.test/api/editor-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ siteId: "pashupati" })
      }),
      { ...TEST_ENV, REQUIRE_EDITOR_AUTH: "true" }
    );
    expect(linkRes.status).toBe(200);
    const linkJson = (await linkRes.json()) as {
      token: string;
      shareUrl: string;
      payload: { siteId: string; role: string };
    };
    expect(linkJson.shareUrl).toBe("https://walk.nepalinmotion.test/pashupati?edit=1");
    expect(linkJson.payload.siteId).toBe("pashupati");

    const verifyNoToken = await handleApiRequest(
      new Request("https://walk.nepalinmotion.test/api/verify-editor-token?siteId=pashupati"),
      TEST_ENV
    );
    expect(verifyNoToken.status).toBe(200);
    const verifyJson = (await verifyNoToken.json()) as {
      valid: boolean;
      payload: { siteId: string; role: string };
    };
    expect(verifyJson.valid).toBe(true);
    expect(verifyJson.payload.siteId).toBe("pashupati");
  });

  it("GET and POST /api/walks-roles allow ONLY admins to assign editor or visitor to non-admin users", async () => {
    const visitorList = await handleApiRequest(
      new Request("https://walk.nepalinmotion.test/api/walks-roles", {
        headers: { "x-walks-actor-role": "visitor" }
      }),
      TEST_ENV
    );
    expect(visitorList.status).toBe(403);

    const editorList = await handleApiRequest(
      new Request("https://walk.nepalinmotion.test/api/walks-roles", {
        headers: { "x-walks-actor-role": "editor" }
      }),
      TEST_ENV
    );
    expect(editorList.status).toBe(403);

    const adminList = await handleApiRequest(
      new Request("https://walk.nepalinmotion.test/api/walks-roles", {
        headers: { "x-walks-actor-role": "admin" }
      }),
      TEST_ENV
    );
    expect(adminList.status).toBe(200);

    // Editor cannot assign roles
    const editorAssign = await handleApiRequest(
      new Request("https://walk.nepalinmotion.test/api/walks-roles", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-walks-actor-role": "editor"
        },
        body: JSON.stringify({ userId: "usr-visitor-01", walksRole: "editor" })
      }),
      TEST_ENV
    );
    expect(editorAssign.status).toBe(403);

    // Admin can promote visitor -> editor
    const promoteRes = await handleApiRequest(
      new Request("https://walk.nepalinmotion.test/api/walks-roles", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-walks-actor-role": "admin"
        },
        body: JSON.stringify({
          userId: "usr-visitor-01",
          walksRole: "editor",
          walksEditorSites: ["pashupati"]
        })
      }),
      TEST_ENV
    );
    expect(promoteRes.status).toBe(200);
    const promoteJson = (await promoteRes.json()) as {
      ok: boolean;
      user: { walksRole: string };
    };
    expect(promoteJson.user.walksRole).toBe("editor");

    // Admin can demote editor -> visitor
    const demoteRes = await handleApiRequest(
      new Request("https://walk.nepalinmotion.test/api/walks-roles", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-walks-actor-role": "admin"
        },
        body: JSON.stringify({ userId: "usr-visitor-01", walksRole: "visitor" })
      }),
      TEST_ENV
    );
    expect(demoteRes.status).toBe(200);

    // Admin cannot assign 'admin' role in-app or modify another admin
    const promoteAdminRes = await handleApiRequest(
      new Request("https://walk.nepalinmotion.test/api/walks-roles", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-walks-actor-role": "admin"
        },
        body: JSON.stringify({ userId: "usr-visitor-01", walksRole: "admin" })
      }),
      TEST_ENV
    );
    expect(promoteAdminRes.status).toBe(403);

    const demoteAdminRes = await handleApiRequest(
      new Request("https://walk.nepalinmotion.test/api/walks-roles", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-walks-actor-role": "admin"
        },
        body: JSON.stringify({ userId: "usr-admin-01", walksRole: "editor" })
      }),
      TEST_ENV
    );
    expect(demoteAdminRes.status).toBe(403);
  });

  it("returns 404 for unknown API routes", async () => {
    const res = await handleApiRequest(
      new Request("https://walk.nepalinmotion.test/api/nonexistent"),
      TEST_ENV
    );
    expect(res.status).toBe(404);
  });
});
