import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/**
 * Next.js only loads `.env*` files from each app directory. This helper reads the
 * monorepo-root `.env.local` so every app shares one local configuration.
 * Explicit process.env values (Vercel, CI, shell) always win.
 *
 * @returns {Record<string, string>} variables to merge into next.config `env`
 */
export function loadRootEnv() {
  const file = path.join(ROOT_DIR, ".env.local");
  /** @type {Record<string, string>} */
  const out = {};
  if (!fs.existsSync(file)) return out;

  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
    if (!match) continue;
    const [, key, rawVal] = match;
    let val = rawVal.trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (process.env[key] === undefined || process.env[key] === "") {
      out[key] = val;
      if (!key.startsWith("NEXT_PUBLIC_")) process.env[key] = val;
    }
  }
  return out;
}
