import {
  EMAIL_PATTERN,
  REF_PATTERN,
  SITE_ID_PATTERN
} from "@nepal-in-motion/shared";

export type ApiEnv = Record<string, string | undefined>;
export { EMAIL_PATTERN, REF_PATTERN, SITE_ID_PATTERN };

export function getEnvVar(
  env: ApiEnv | undefined,
  key: string
): string | undefined {
  const val =
    env?.[key] ??
    (typeof process !== "undefined" ? process.env?.[key] : undefined);
  return val && val.trim().length > 0 ? val.trim() : undefined;
}

export function jsonResponse(
  data: unknown,
  status = 200,
  extraHeaders?: Record<string, string>
): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...extraHeaders
    }
  });
}

export function sanitizeOptionalEmail(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 254) return undefined;
  return EMAIL_PATTERN.test(trimmed) ? trimmed : undefined;
}

export function sanitizeOptionalRef(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  return REF_PATTERN.test(trimmed) ? trimmed : undefined;
}

export function deriveSafeOrigin(request: Request): string {
  const reqUrl = new URL(request.url);
  const originHeader = request.headers.get("origin");
  if (originHeader) {
    try {
      const parsedOrigin = new URL(originHeader);
      if (
        (parsedOrigin.protocol === "http:" ||
          parsedOrigin.protocol === "https:") &&
        parsedOrigin.host === reqUrl.host
      ) {
        return parsedOrigin.origin;
      }
    } catch {
      // Ignore invalid Origin header and fall back to request URL origin
    }
  }
  return reqUrl.origin;
}

export async function readJsonBody(
  request: Request
): Promise<Record<string, unknown> | null> {
  try {
    const parsed = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return null;
    }
    return parsed as Record<string, unknown>;
  } catch {
    return null;
  }
}
