"use client";

/**
 * Cart state. Stores ONLY { id, size, qty } (in localStorage when available, otherwise in memory).
 * Prices always come from the latest product data via src/lib/pricing.ts.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  MAX_CART_LINES, MAX_QTY_PER_LINE, priceCart,
  type AdjustedLine, type CartLine, type DeliveryArea, type PricedCart, type RemovedLine,
} from "@/lib/pricing";
import { SIZE_KEYS, type CartProduct, type Settings, type SizeKey } from "@/lib/types";
import { STORAGE_KEYS, storageAvailable, storageGet, storageSet } from "./storage";

export interface CartNotices {
  removed: RemovedLine[];
  adjusted: AdjustedLine[];
}

export type AddResult = "added" | "capped" | "full";

interface CartContextValue {
  ready: boolean;
  persistent: boolean;
  lines: CartLine[];
  products: ReadonlyMap<string, CartProduct>;
  settings: Settings;
  notices: CartNotices;
  dismissNotices: () => void;
  price: (area: DeliveryArea) => PricedCart;
  add: (id: string, size: SizeKey, qty: number) => AddResult;
  setQty: (id: string, size: SizeKey, qty: number) => void;
  remove: (id: string, size: SizeKey) => void;
  clear: () => void;
  count: number;
}

const CartContext = createContext<CartContextValue | null>(null);

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}

/** Parse untrusted JSON from storage into cart lines. Anything odd is dropped. */
function parseStored(raw: string | null): CartLine[] {
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    const out: CartLine[] = [];
    for (const item of data.slice(0, 50)) {
      if (!item || typeof item !== "object") continue;
      const { id, size, qty } = item as Record<string, unknown>;
      if (typeof id !== "string" || id.length > 80) continue;
      if (typeof size !== "string" || !(SIZE_KEYS as readonly string[]).includes(size)) continue;
      if (typeof qty !== "number" || !Number.isFinite(qty)) continue;
      out.push({ id, size: size as SizeKey, qty });
    }
    return out;
  } catch {
    return [];
  }
}

const sameLine = (a: CartLine, id: string, size: SizeKey) => a.id === id && a.size === size;
const EMPTY_NOTICES: CartNotices = { removed: [], adjusted: [] };

export function CartProvider({
  products: productList,
  settings,
  children,
}: {
  products: CartProduct[];
  settings: Settings;
  children: ReactNode;
}) {
  const products = useMemo(() => new Map(productList.map((p) => [p.id, p])), [productList]);
  const [lines, setLines] = useState<CartLine[]>([]);
  const [ready, setReady] = useState(false);
  const [persistent, setPersistent] = useState(true);
  const [notices, setNotices] = useState<CartNotices>(EMPTY_NOTICES);

  /** Validate stored lines against the latest products and report what changed. */
  const reconcile = useCallback(
    (stored: CartLine[]) => {
      const priced = priceCart(stored, products, settings, "phnom_penh");
      const clean = priced.lines.map(({ id, size, qty }) => ({ id, size, qty }));
      if (priced.removed.length || priced.adjusted.length) {
        setNotices({ removed: priced.removed, adjusted: priced.adjusted });
      }
      return clean;
    },
    [products, settings],
  );

  // Load once after hydration (never during SSR, so server and client markup match).
  useEffect(() => {
    const ok = storageAvailable();
    const clean = reconcile(parseStored(ok ? storageGet(STORAGE_KEYS.cart) : null));
    setPersistent(ok);
    setLines(clean);
    setReady(true);
  }, [reconcile]);

  // Persist changes.
  useEffect(() => {
    if (!ready) return;
    if (!storageSet(STORAGE_KEYS.cart, JSON.stringify(lines))) setPersistent(false);
  }, [lines, ready]);

  // Keep several open tabs in sync.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEYS.cart) setLines(reconcile(parseStored(e.newValue)));
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [reconcile]);

  const add = useCallback(
    (id: string, size: SizeKey, qty: number): AddResult => {
      const existing = lines.find((l) => sameLine(l, id, size));
      if (!existing && lines.length >= MAX_CART_LINES) return "full";
      const wanted = (existing?.qty ?? 0) + qty;
      const next = Math.min(MAX_QTY_PER_LINE, Math.max(1, wanted));
      setLines((prev) =>
        prev.some((l) => sameLine(l, id, size))
          ? prev.map((l) => (sameLine(l, id, size) ? { ...l, qty: next } : l))
          : [...prev, { id, size, qty: next }],
      );
      return next < wanted ? "capped" : "added";
    },
    [lines],
  );

  const setQty = useCallback((id: string, size: SizeKey, qty: number) => {
    const q = Math.min(MAX_QTY_PER_LINE, Math.max(1, Math.floor(qty)));
    setLines((prev) => prev.map((l) => (sameLine(l, id, size) ? { ...l, qty: q } : l)));
  }, []);

  const remove = useCallback((id: string, size: SizeKey) => {
    setLines((prev) => prev.filter((l) => !sameLine(l, id, size)));
  }, []);

  const clear = useCallback(() => setLines([]), []);
  const dismissNotices = useCallback(() => setNotices(EMPTY_NOTICES), []);
  const price = useCallback((area: DeliveryArea) => priceCart(lines, products, settings, area), [lines, products, settings]);

  const value = useMemo<CartContextValue>(
    () => ({
      ready, persistent, lines, products, settings, notices, dismissNotices, price, add, setQty, remove, clear,
      count: lines.reduce((n, l) => n + l.qty, 0),
    }),
    [ready, persistent, lines, products, settings, notices, dismissNotices, price, add, setQty, remove, clear],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
