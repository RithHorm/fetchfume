/**
 * localStorage wrappers. Every access is wrapped in try/catch: storage can be disabled,
 * full, or throw in private modes and some in-app webviews. Callers must work without it.
 */
export function storageGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function storageSet(key: string, value: string): boolean {
  try {
    window.localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

export function storageRemove(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}

export function storageAvailable(): boolean {
  try {
    const k = "__ff_test__";
    window.localStorage.setItem(k, "1");
    window.localStorage.removeItem(k);
    return true;
  } catch {
    return false;
  }
}

export const STORAGE_KEYS = {
  lang: "ff-lang", // must match public/lang-init.js
  cart: "ff-cart-v1",
  pendingOrder: "ff-pending-order-v1",
} as const;
