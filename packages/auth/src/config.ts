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
}

const ALLOWED_REDIRECT_HOSTS = new Set([
  "nepalinmotion.com",
  "www.nepalinmotion.com",
  "accounts.nepalinmotion.com",
  "invites.nepalinmotion.com",
  "walks.nepalinmotion.com",
  "makes.nepalinmotion.com",
  "competes.nepalinmotion.com",
  "invests.nepalinmotion.com",
  "innovates.nepalinmotion.com",
  "nepalinvites.com",
  "www.nepalinvites.com",
  "walk.nepalinvites.com",
  "localhost",
  "127.0.0.1"
]);

export function readAuthConfig(): AuthConfig {
  return {
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
    supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
    cookieDomain: process.env.NEXT_PUBLIC_COOKIE_DOMAIN || undefined,
    accountsUrl:
      process.env.NEXT_PUBLIC_ACCOUNTS_URL ?? "http://localhost:5175"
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
    if (isHttp && ALLOWED_REDIRECT_HOSTS.has(parsed.hostname)) {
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
  return {
    ...(cookieDomain ? { domain: cookieDomain } : {}),
    path: "/",
    sameSite: "lax",
    secure: isProd
  };
}
