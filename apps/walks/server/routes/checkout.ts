import type { EntitlementPayload } from "@nepal-in-motion/shared";
import {
  getEntitlementSecret,
  signEntitlementToken,
  signSandboxSession,
  verifyEntitlementToken,
  verifySandboxSession,
  verifyStripeWebhookSignature
} from "../entitlements.ts";
import {
  deriveSafeOrigin,
  getEnvVar,
  jsonResponse,
  readJsonBody,
  sanitizeOptionalEmail,
  sanitizeOptionalRef,
  SITE_ID_PATTERN,
  type ApiEnv
} from "../http.ts";

const SITE_PRICING_CENTS: Record<string, { cents: number; title: string }> = {
  pashupati: {
    cents: 499,
    title: "Pashupatinath Audio Walk Pass"
  },
  valley: {
    cents: 1499,
    title: "Kathmandu Valley Heritage Pass"
  }
};

async function dispatchReceiptEmail(
  env: ApiEnv | undefined,
  params: { email?: string; siteId: string; magicLink: string; origin: string }
): Promise<void> {
  if (!params.email) return;
  const resendKey = getEnvVar(env, "RESEND_API_KEY");
  const absoluteMagicLink = `${params.origin}${params.magicLink}`;
  if (!resendKey) {
    console.info(
      JSON.stringify({
        type: "receipt_preview",
        siteId: params.siteId,
        magicLink: params.magicLink
      })
    );
    return;
  }
  try {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        from: "Nepal Invites Walks <walks@nepalinvites.com>",
        to: [params.email],
        subject: `Your ${params.siteId} Audio Walk Pass & Magic Link`,
        text: `Thank you for unlocking your Nepal Heritage Audio Walk. Restore your pass anytime on any device: ${absoluteMagicLink}`
      })
    });
  } catch (err) {
    console.warn("Receipt email dispatch failed:", err);
  }
}

async function issueEntitlementMagicLink(
  env: ApiEnv | undefined,
  params: {
    siteId: string;
    sessionId: string;
    email?: string;
    ref?: string;
    origin: string;
  }
): Promise<{
  payload: EntitlementPayload;
  token: string;
  magicLink: string;
}> {
  const secret = getEntitlementSecret(env);
  const payload: EntitlementPayload = {
    siteId: params.siteId,
    passType: params.siteId === "valley" ? "valley" : "single",
    sessionId: params.sessionId,
    ...(params.email ? { email: params.email } : {}),
    ...(params.ref ? { ref: params.ref } : {}),
    iat: Math.floor(Date.now() / 1000)
  };
  const token = await signEntitlementToken(payload, secret);
  const magicLink = `/${params.siteId}?token=${encodeURIComponent(token)}`;
  await dispatchReceiptEmail(env, {
    email: params.email,
    siteId: params.siteId,
    magicLink,
    origin: params.origin
  });
  return { payload, token, magicLink };
}

export async function handleCheckout(
  request: Request,
  env?: ApiEnv
): Promise<Response> {
  const body = await readJsonBody(request);
  if (!body) {
    return jsonResponse({ error: "Invalid JSON body" }, 400);
  }
  const siteId = typeof body.siteId === "string" ? body.siteId.trim() : "";
  if (!siteId || !SITE_ID_PATTERN.test(siteId)) {
    return jsonResponse({ error: "Invalid siteId" }, 400);
  }

  const email = sanitizeOptionalEmail(body.email);
  const ref = sanitizeOptionalRef(body.ref);
  const pricing = SITE_PRICING_CENTS[siteId] ?? {
    cents: 499,
    title: `${siteId} Audio Walk Pass`
  };
  const origin = deriveSafeOrigin(request);
  const stripeSecret = getEnvVar(env, "STRIPE_SECRET_KEY");

  if (stripeSecret) {
    const form = new URLSearchParams();
    form.set("mode", "payment");
    form.set("line_items[0][price_data][currency]", "usd");
    form.set("line_items[0][price_data][unit_amount]", String(pricing.cents));
    form.set("line_items[0][price_data][product_data][name]", pricing.title);
    form.set("line_items[0][quantity]", "1");
    form.set("metadata[siteId]", siteId);
    if (ref) form.set("metadata[ref]", ref);
    if (email) form.set("customer_email", email);
    form.set(
      "success_url",
      `${origin}/${siteId}?session_id={CHECKOUT_SESSION_ID}`
    );
    form.set("cancel_url", `${origin}/${siteId}?checkout=cancelled`);

    const stripeRes = await fetch(
      "https://api.stripe.com/v1/checkout/sessions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${stripeSecret}`,
          "Content-Type": "application/x-www-form-urlencoded"
        },
        body: form.toString()
      }
    );

    if (!stripeRes.ok) {
      const errText = await stripeRes.text();
      return jsonResponse(
        { error: "Stripe checkout creation failed", details: errText },
        502
      );
    }

    const stripeData = (await stripeRes.json()) as {
      id: string;
      url: string;
    };
    return jsonResponse({
      mode: "stripe",
      sessionId: stripeData.id,
      checkoutUrl: stripeData.url
    });
  }

  const secret = getEntitlementSecret(env);
  const sessionId = await signSandboxSession(
    {
      siteId,
      email,
      ref,
      iat: Math.floor(Date.now() / 1000)
    },
    secret
  );
  const checkoutUrl = `/${siteId}?session_id=${encodeURIComponent(
    sessionId
  )}&sandbox=1`;
  return jsonResponse({
    mode: "sandbox",
    sessionId,
    checkoutUrl
  });
}

export async function handleVerifySession(
  request: Request,
  env?: ApiEnv
): Promise<Response> {
  const body = await readJsonBody(request);
  if (!body) {
    return jsonResponse({ error: "Invalid JSON body" }, 400);
  }
  const sessionId =
    typeof body.sessionId === "string" ? body.sessionId.trim() : "";
  if (!sessionId) {
    return jsonResponse({ valid: false, error: "Missing sessionId" }, 400);
  }

  const stripeSecret = getEnvVar(env, "STRIPE_SECRET_KEY");
  const secret = getEntitlementSecret(env);
  let siteId: string | undefined;
  let ref: string | undefined;
  let email: string | undefined;

  if (stripeSecret) {
    if (sessionId.startsWith("cs_demo_")) {
      return jsonResponse(
        { valid: false, error: "Sandbox sessions disabled in live mode" },
        400
      );
    }
    if (!/^cs_[a-zA-Z0-9_]+$/.test(sessionId)) {
      return jsonResponse(
        { valid: false, error: "Invalid Stripe sessionId" },
        400
      );
    }
    const stripeRes = await fetch(
      `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(
        sessionId
      )}`,
      {
        headers: {
          Authorization: `Bearer ${stripeSecret}`
        }
      }
    );
    if (!stripeRes.ok) {
      return jsonResponse(
        { valid: false, error: "Unable to verify Stripe session" },
        400
      );
    }
    const session = (await stripeRes.json()) as {
      payment_status?: string;
      metadata?: Record<string, string>;
      customer_details?: { email?: string };
      customer_email?: string;
    };
    if (session.payment_status !== "paid") {
      return jsonResponse(
        { valid: false, error: "Checkout session is not paid" },
        402
      );
    }
    siteId = session.metadata?.siteId;
    ref = sanitizeOptionalRef(session.metadata?.ref);
    email = sanitizeOptionalEmail(
      session.customer_details?.email ?? session.customer_email
    );
  } else {
    const verified = await verifySandboxSession(sessionId, secret);
    if (!verified.valid) {
      return jsonResponse({ valid: false, error: verified.reason }, 400);
    }
    siteId = verified.data.siteId;
    ref = sanitizeOptionalRef(verified.data.ref);
    email = sanitizeOptionalEmail(verified.data.email);
  }

  if (!siteId || !SITE_ID_PATTERN.test(siteId)) {
    return jsonResponse(
      { valid: false, error: "Verified session missing valid siteId" },
      400
    );
  }

  const issued = await issueEntitlementMagicLink(env, {
    siteId,
    sessionId,
    email,
    ref,
    origin: deriveSafeOrigin(request)
  });

  return jsonResponse({
    valid: true,
    token: issued.token,
    magicLink: issued.magicLink,
    payload: issued.payload
  });
}

export async function handleVerifyToken(
  request: Request,
  url: URL,
  env?: ApiEnv
): Promise<Response> {
  let token = "";
  let siteId = "";
  if (request.method.toUpperCase() === "GET") {
    token = url.searchParams.get("token")?.trim() ?? "";
    siteId = url.searchParams.get("siteId")?.trim() ?? "";
  } else {
    const body = await readJsonBody(request);
    if (!body) {
      return jsonResponse({ valid: false, reason: "Invalid JSON body" }, 400);
    }
    token = typeof body.token === "string" ? body.token.trim() : "";
    siteId = typeof body.siteId === "string" ? body.siteId.trim() : "";
  }

  if (!token) {
    return jsonResponse({ valid: false, reason: "Missing token" }, 401);
  }

  const secret = getEntitlementSecret(env);
  const verified = await verifyEntitlementToken(token, secret);
  if (!verified.valid) {
    return jsonResponse({ valid: false, reason: verified.reason }, 401);
  }

  if (
    siteId &&
    verified.payload.siteId !== siteId &&
    verified.payload.passType !== "valley"
  ) {
    return jsonResponse(
      { valid: false, reason: "Token does not cover requested site" },
      401
    );
  }

  return jsonResponse({
    valid: true,
    payload: verified.payload
  });
}

export async function handleStripeWebhook(
  request: Request,
  env?: ApiEnv
): Promise<Response> {
  const webhookSecret = getEnvVar(env, "STRIPE_WEBHOOK_SECRET");
  if (!webhookSecret) {
    return jsonResponse(
      { error: "STRIPE_WEBHOOK_SECRET is not configured" },
      400
    );
  }
  const rawBody = await request.text();
  const sigHeader = request.headers.get("stripe-signature");
  const sigResult = await verifyStripeWebhookSignature(
    rawBody,
    sigHeader,
    webhookSecret
  );
  if (!sigResult.valid) {
    return jsonResponse(
      { error: sigResult.reason ?? "Invalid webhook signature" },
      400
    );
  }

  let event: {
    type?: string;
    data?: {
      object?: {
        id?: string;
        metadata?: Record<string, string>;
        customer_details?: { email?: string };
        customer_email?: string;
      };
    };
  };
  try {
    event = JSON.parse(rawBody);
  } catch {
    return jsonResponse({ error: "Invalid webhook JSON" }, 400);
  }

  if (event.type === "checkout.session.completed") {
    const obj = event.data?.object;
    const siteId = obj?.metadata?.siteId;
    const sessionId = obj?.id;
    if (siteId && SITE_ID_PATTERN.test(siteId) && sessionId) {
      const email = sanitizeOptionalEmail(
        obj?.customer_details?.email ?? obj?.customer_email
      );
      const ref = sanitizeOptionalRef(obj?.metadata?.ref);
      const issued = await issueEntitlementMagicLink(env, {
        siteId,
        sessionId,
        email,
        ref,
        origin: deriveSafeOrigin(request)
      });
      return jsonResponse({ received: true, magicLink: issued.magicLink });
    }
  }

  return jsonResponse({ received: true });
}
