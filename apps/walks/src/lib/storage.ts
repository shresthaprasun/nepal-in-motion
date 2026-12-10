export interface StorageWriteResult {
  ok: boolean;
  quotaExceeded: boolean;
}

function isQuotaError(err: unknown): boolean {
  if (!(err instanceof DOMException)) return false;
  return (
    err.name === "QuotaExceededError" ||
    err.name === "NS_ERROR_DOM_QUOTA_REACHED" ||
    err.code === 22 ||
    err.code === 1014
  );
}

export function readStorageString(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeStorageString(
  key: string,
  value: string
): StorageWriteResult {
  if (typeof window === "undefined") {
    return { ok: false, quotaExceeded: false };
  }
  try {
    window.localStorage.setItem(key, value);
    return { ok: true, quotaExceeded: false };
  } catch (err) {
    return { ok: false, quotaExceeded: isQuotaError(err) };
  }
}

export function removeStorageKey(key: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore storage access errors
  }
}

export function readStorageJson<T>(key: string): T | null {
  const raw = readStorageString(key);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function writeStorageJson(
  key: string,
  value: unknown
): StorageWriteResult {
  try {
    return writeStorageString(key, JSON.stringify(value));
  } catch {
    return { ok: false, quotaExceeded: false };
  }
}
