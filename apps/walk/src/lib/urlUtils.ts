export function stripQueryParams(keys: string[]): boolean {
  if (typeof window === "undefined" || keys.length === 0) return false;
  try {
    const url = new URL(window.location.href);
    let changed = false;
    for (const key of keys) {
      if (url.searchParams.has(key)) {
        url.searchParams.delete(key);
        changed = true;
      }
    }
    if (changed) {
      const next = `${url.pathname}${url.search}${url.hash}`;
      window.history.replaceState(null, "", next);
    }
    return changed;
  } catch {
    return false;
  }
}
