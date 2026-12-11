declare const process: {
  env: Record<string, string | undefined>;
};

export type NepalProvince =
  | "Koshi"
  | "Madhesh"
  | "Bagmati"
  | "Gandaki"
  | "Lumbini"
  | "Karnali"
  | "Sudurpashchim";

export const NEPAL_PROVINCES: NepalProvince[] = [
  "Koshi",
  "Madhesh",
  "Bagmati",
  "Gandaki",
  "Lumbini",
  "Karnali",
  "Sudurpashchim"
];

export interface LocalizedLabel {
  en: string;
  ne: string;
}

export interface EcosystemUrls {
  portal: string;
  invites: string;
  walks: string;
  makes: string;
  competes: string;
  invests: string;
  innovates: string;
  accounts: string;
}

function stripTrailingSlash(url: string): string {
  return url.replace(/\/+$/, "");
}

/**
 * Returns the canonical URLs for all Nepal in Motion apps.
 * Uses literal `process.env.NEXT_PUBLIC_*` lookups so Next.js / Turbopack
 * statically inlines values into client bundles at build time.
 */
export function getEcosystemUrls(): EcosystemUrls {
  return {
    portal: stripTrailingSlash(
      process.env.NEXT_PUBLIC_PORTAL_URL?.trim() || "http://localhost:5170"
    ),
    walks: stripTrailingSlash(
      process.env.NEXT_PUBLIC_WALKS_APP_URL?.trim() || "http://localhost:5173"
    ),
    invites: stripTrailingSlash(
      process.env.NEXT_PUBLIC_INVITES_APP_URL?.trim() || "http://localhost:5174"
    ),
    accounts: stripTrailingSlash(
      process.env.NEXT_PUBLIC_ACCOUNTS_URL?.trim() || "http://localhost:5175"
    ),
    makes: stripTrailingSlash(
      process.env.NEXT_PUBLIC_MAKES_APP_URL?.trim() || "http://localhost:5176"
    ),
    competes: stripTrailingSlash(
      process.env.NEXT_PUBLIC_COMPETES_APP_URL?.trim() || "http://localhost:5177"
    ),
    invests: stripTrailingSlash(
      process.env.NEXT_PUBLIC_INVESTS_APP_URL?.trim() || "http://localhost:5178"
    ),
    innovates: stripTrailingSlash(
      process.env.NEXT_PUBLIC_INNOVATES_APP_URL?.trim() || "http://localhost:5179"
    )
  };
}

/**
 * Creates a lazily-initialized `globalThis`-backed in-memory store accessor
 * that survives Next.js HMR reloads during local development.
 */
export function createGlobalStore<T>(
  key: string,
  createInitial: () => T
): () => T {
  return () => {
    const holder = globalThis as unknown as Record<string, T | undefined>;
    if (!holder[key]) {
      holder[key] = createInitial();
    }
    return holder[key] as T;
  };
}

/**
 * Case-insensitive substring check across multiple optional text fields.
 */
export function matchesSearchQuery(
  query: string | undefined,
  fields: Array<string | undefined>
): boolean {
  const q = query?.trim().toLowerCase() ?? "";
  if (!q) return true;
  return fields.filter(Boolean).join(" ").toLowerCase().includes(q);
}

/**
 * Splits a comma-separated input string into trimmed non-empty tokens.
 */
export function parseCommaList(raw: string): string[] {
  return raw
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);
}
