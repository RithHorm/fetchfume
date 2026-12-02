/** Pure helpers that derive display facts from a Product. */
import type { Product, SizeOption } from "./types";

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
