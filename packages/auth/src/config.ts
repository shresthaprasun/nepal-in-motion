export interface AuthConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
  cookieDomain?: string;
  accountsUrl: string;
}

export interface AuthUserSummary {
  id: string;
  email: string;
  fullName?: string;
  avatarUrl?: string;
  provider?: string;
  invitesHostType?: "individual" | "group" | "organization" | null;
  walksRole?: "admin" | "editor" | "visitor";
  walksEditorSites?: string[];
}

const ALLOWED_APEX_DOMAINS = ["nepalinmotion.com", "nepalinvites.com"] as const;
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1"]);

function isAllowedRedirectHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (LOCAL_HOSTS.has(lower)) return true;
  return ALLOWED_APEX_DOMAINS.some(
    (apex) => lower === apex || lower.endsWith(`.${apex}`)
  );
}

/**
 * Normalizes a cookie domain so accidental URLs (e.g. "https://www.nepalinmotion.com/")
 * don't throw `TypeError: option domain is invalid` in the cookie serializer.
 */
export function normalizeCookieDomain(
  raw: string | null | undefined
): string | undefined {
  const trimmed = raw?.trim();
  if (!trimmed) return undefined;

  let host = trimmed;
  if (/^https?:\/\//i.test(host)) {
    try {
      host = new URL(host).hostname;
    } catch {
      return undefined;
    }
  } else {
    host = host.replace(/\/.*$/, "");
  }

  host = host.toLowerCase();
  if (!host || LOCAL_HOSTS.has(host)) return undefined;

  if (host.startsWith("www.")) {
    host = `.${host.slice(4)}`;
  }

  return host;
}

export function readAuthConfig(): AuthConfig {
  return {
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || "",
    supabaseAnonKey:
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY?.trim() ||
      "",
    cookieDomain: normalizeCookieDomain(process.env.NEXT_PUBLIC_COOKIE_DOMAIN),
    accountsUrl: (
      process.env.NEXT_PUBLIC_ACCOUNTS_URL?.trim() || "http://localhost:5175"
    ).replace(/\/+$/, "")
  };
}

export function isSupabaseConfigured(config: AuthConfig = readAuthConfig()): boolean {
  return Boolean(config.supabaseUrl && config.supabaseAnonKey);
}

/**
 * Validates `?next=` redirect URLs so accounts.nepalinmotion.com only redirects
 * back to trusted Nepal in Motion subdomains or localhost (prevents open redirects).
 */
export function resolveSafeRedirectUrl(
  rawNext: string | null | undefined,
  fallback = "https://nepalinmotion.com"
): string {
  if (!rawNext?.trim()) return fallback;
  const trimmed = rawNext.trim();
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    const isHttp = parsed.protocol === "https:" || parsed.protocol === "http:";
    if (isHttp && isAllowedRedirectHost(parsed.hostname)) {
      return parsed.toString();
    }
  } catch {
    // Fall through to fallback
  }
  return fallback;
}

export function buildAccountsSignInUrl(
  returnTo: string,
  accountsBaseUrl = readAuthConfig().accountsUrl
): string {
  const base = accountsBaseUrl.replace(/\/+$/, "");
  const params = new URLSearchParams({ next: returnTo });
  return `${base}/?${params.toString()}`;
}

export function buildSharedCookieOptions(cookieDomain?: string): {
  domain?: string;
  path: string;
  sameSite: "lax";
  secure: boolean;
} {
  const isProd = process.env.NODE_ENV === "production";
  const normalizedDomain = normalizeCookieDomain(cookieDomain);
  return {
    ...(normalizedDomain ? { domain: normalizedDomain } : {}),
    path: "/",
    sameSite: "lax",
    secure: isProd
  };
}
