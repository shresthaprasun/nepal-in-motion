import { getEnvVar, jsonResponse, type ApiEnv } from "./http.ts";
import { handlePostEvent } from "./routes/analytics.ts";
import {
  handleCheckout,
  handleStripeWebhook,
  handleVerifySession,
  handleVerifyToken
} from "./routes/checkout.ts";
import {
  handleCreateEditorLink,
  handleVerifyEditorToken
} from "./routes/editorAuth.ts";
import {
  handleAssignWalksRole,
  handleGetWalksRoles,
  resetWalksRolesForTests
} from "./routes/roles.ts";
import { handleSaveSite } from "./routes/siteSave.ts";
import {
  handleGetVotes,
  handlePostVote,
  resetInMemoryStateForTests as resetVotesForTests
} from "./routes/votes.ts";

export function resetInMemoryStateForTests(): void {
  resetVotesForTests();
  resetWalksRolesForTests();
}
export type { ApiEnv };

export async function handleApiRequest(
  request: Request,
  env?: ApiEnv
): Promise<Response> {
  const url = new URL(request.url);
  const pathname = url.pathname;
  const method = request.method.toUpperCase();

  if (pathname === "/api/health" && method === "GET") {
    const mode: "stripe" | "sandbox" = getEnvVar(env, "STRIPE_SECRET_KEY")
      ? "stripe"
      : "sandbox";
    return jsonResponse({ ok: true, mode });
  }

  if (pathname === "/api/checkout" && method === "POST") {
    return handleCheckout(request, env);
  }

  if (pathname === "/api/verify-session" && method === "POST") {
    return handleVerifySession(request, env);
  }

  if (
    pathname === "/api/verify-token" &&
    (method === "POST" || method === "GET")
  ) {
    return handleVerifyToken(request, url, env);
  }

  if (pathname === "/api/webhook/stripe" && method === "POST") {
    return handleStripeWebhook(request, env);
  }

  if (pathname === "/api/editor-link" && method === "POST") {
    return handleCreateEditorLink(request, env);
  }

  if (pathname === "/api/verify-editor-token" && method === "GET") {
    return handleVerifyEditorToken(url, env);
  }

  if (pathname === "/api/site-save" && method === "POST") {
    return handleSaveSite(request, env);
  }

  if (pathname === "/api/walks-roles" && method === "GET") {
    return handleGetWalksRoles(request, env);
  }

  if (pathname === "/api/walks-roles" && method === "POST") {
    return handleAssignWalksRole(request, env);
  }

  if (pathname === "/api/votes" && method === "GET") {
    return handleGetVotes();
  }

  if (pathname === "/api/vote" && method === "POST") {
    return handlePostVote(request);
  }

  if (pathname === "/api/event" && method === "POST") {
    return handlePostEvent(request);
  }

  return jsonResponse({ error: "Not found" }, 404);
}
