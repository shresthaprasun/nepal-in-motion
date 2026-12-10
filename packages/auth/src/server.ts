import { createServerClient, type CookieOptions } from "@supabase/ssr";
import type { EmailOtpType } from "@supabase/supabase-js";
import {
  buildSharedCookieOptions,
  isSupabaseConfigured,
  readAuthConfig
} from "./config.js";

export type ServerSupabaseClient = ReturnType<typeof createServerClient>;
export type { EmailOtpType };

export interface ServerCookieAdapter {
  getAll: () => Array<{ name: string; value: string }>;
  setAll?: (
    cookies: Array<{ name: string; value: string; options: CookieOptions }>
  ) => void;
}

export function createServerSupabaseClient(
  cookieAdapter: ServerCookieAdapter
): ServerSupabaseClient | null {
  const cfg = readAuthConfig();
  if (!isSupabaseConfigured(cfg)) return null;

  const shared = buildSharedCookieOptions(cfg.cookieDomain);

  return createServerClient(cfg.supabaseUrl, cfg.supabaseAnonKey, {
    cookieOptions: shared,
    cookies: {
      getAll() {
        return cookieAdapter.getAll();
      },
      setAll(cookiesToSet) {
        if (!cookieAdapter.setAll) return;
        cookieAdapter.setAll(
          cookiesToSet.map(({ name, value, options }) => ({
            name,
            value,
            options: {
              ...options,
              ...shared
            }
          }))
        );
      }
    }
  });
}

export {
  buildAccountsSignInUrl,
  buildSharedCookieOptions,
  isSupabaseConfigured,
  readAuthConfig,
  resolveSafeRedirectUrl,
  type AuthConfig,
  type AuthUserSummary
} from "./config.js";
