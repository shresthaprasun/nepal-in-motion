"use client";

import { createBrowserClient } from "@supabase/ssr";
import {
  buildSharedCookieOptions,
  isSupabaseConfigured,
  readAuthConfig
} from "./config.js";

export type BrowserSupabaseClient = ReturnType<typeof createBrowserClient>;

let cachedBrowserClient: BrowserSupabaseClient | null = null;

export function getBrowserSupabaseClient(): BrowserSupabaseClient | null {
  const cfg = readAuthConfig();
  if (!isSupabaseConfigured(cfg)) return null;

  if (!cachedBrowserClient) {
    cachedBrowserClient = createBrowserClient(
      cfg.supabaseUrl,
      cfg.supabaseAnonKey,
      {
        cookieOptions: buildSharedCookieOptions(cfg.cookieDomain)
      }
    );
  }
  return cachedBrowserClient;
}

export function supportsPasskeys(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.PublicKeyCredential !== "undefined" &&
    Boolean(navigator.credentials)
  );
}
