/** Pure helpers that derive display facts from a Product. */
import type { Product, SizeKey, SizeOption } from "./types";

export function effectivePrice(size: SizeOption): number {
  return size.salePrice ?? size.price;
}

export function isAvailable(size: SizeOption): boolean {
  return size.stock !== "sold_out";
}

export function isOnSale(product: Pick<Product, "sizes">): boolean {
  return product.sizes.some((s) => s.salePrice !== null && isAvailable(s));
}

export function isLowStock(product: Pick<Product, "sizes">): boolean {
  return product.sizes.some((s) => s.stock === "low");
}

export function isAllSoldOut(product: Pick<Product, "sizes">): boolean {
  return product.sizes.every((s) => !isAvailable(s));
}

/**
 * The "from $X" price: cheapest available size (after sale prices).
 * If everything is sold out, the cheapest size overall.
 */
export function fromPrice(product: Pick<Product, "sizes">): { price: number; regular: number | null } {
  const pool = product.sizes.filter(isAvailable);
  const list = pool.length > 0 ? pool : product.sizes;
  let best: SizeOption | undefined;
  for (const s of list) {
    if (!best || effectivePrice(s) < effectivePrice(best)) best = s;
  }
  if (!best) return { price: 0, regular: null };
  return { price: effectivePrice(best), regular: best.salePrice !== null ? best.price : null };
}

export function findSize(product: Pick<Product, "sizes">, size: string): SizeOption | undefined {
  return product.sizes.find((s) => s.size === size);
}

const SIZE_ORDER: Record<SizeKey, number> = { "10": 0, "20": 1, "30": 2, full: 3 };

/** One row of the compact price table shown on cards and product pages. */
export interface PriceRow {
  size: SizeKey;
  ml: number | null;
  /** Compact English label: "10ML", "BOX 100ML", or "BOX" when full_ml is missing. */
  label: string;
  /** Price charged (sale price when valid). */
  price: number;
  /** Normal price when on sale (shown struck through), else null. */
  regular: number | null;
  soldOut: boolean;
}

export function compactSizeLabel(size: SizeKey, ml: number | null): string {
  if (size !== "full") return `${size}ML`;
  return ml ? `BOX ${ml}ML` : "BOX";
}

/**
 * EVERY offered size, in the order 10 / 20 / 30 / full box.
 * (The old UI only ever showed `fromPrice`, the cheapest size, so the full box never appeared.)
 */
export function priceRows(product: Pick<Product, "sizes">): PriceRow[] {
  return [...product.sizes]
    .sort((a, b) => SIZE_ORDER[a.size] - SIZE_ORDER[b.size])
    .map((s) => ({
      size: s.size,
      ml: s.ml,
      label: compactSizeLabel(s.size, s.ml),
      price: effectivePrice(s),
      regular: s.salePrice !== null ? s.price : null,
      soldOut: !isAvailable(s),
    }));
}

/** Price normalised to 10ml: the 10ml price, else the cheapest other size scaled to 10ml. */
export function pricePer10ml(product: Pick<Product, "sizes">): number | null {
  const available = product.sizes.filter(isAvailable);
  const pool = available.length > 0 ? available : product.sizes;
  const ten = pool.find((s) => s.size === "10");
  if (ten) return effectivePrice(ten);
  let best: number | null = null;
  for (const s of pool) {
    const ml = s.ml;
    if (!ml) continue;
    const per10 = Math.round((effectivePrice(s) / ml) * 10 * 100) / 100;
    if (best === null || per10 < best) best = per10;
  }
  return best;
}

/**
 * "You may also like": products sharing at least one occasion, excluding the product itself.
 * Available products first; otherwise the original (Sheet) order is kept.
 */
export function relatedProducts<T extends Pick<Product, "id" | "occasions" | "sizes">>(
  product: Pick<Product, "id" | "occasions">,
  all: readonly T[],
  limit = 4,
): T[] {
  const matches = all.filter((p) => p.id !== product.id && p.occasions.some((o) => product.occasions.includes(o)));
  const available = matches.filter((p) => !isAllSoldOut(p));
  const soldOut = matches.filter((p) => isAllSoldOut(p));
  return [...available, ...soldOut].slice(0, limit);
}
