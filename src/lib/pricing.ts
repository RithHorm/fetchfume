/**
 * THE single source of truth for prices, totals and delivery.
 *
 * Pure function, no browser or Node APIs. In v1 it runs in the browser (cart/checkout).
 * When ABA PayWay is added, the server must call this exact function with the cart
 * lines (id + size + qty only) and fresh product data from the Sheet/database, and
 * never trust any amount sent by the browser.
 *
 * All arithmetic is done in integer cents.
 */
import type { CartProduct, Settings, SizeKey } from "./types";

export const MAX_QTY_PER_LINE = 10;
export const MAX_CART_LINES = 20;

export type DeliveryArea = "phnom_penh" | "province";

export interface CartLine {
  id: string;
  size: SizeKey;
  qty: number;
}

export interface PricedLine {
  id: string;
  size: SizeKey;
  qty: number;
  name: string;
  brand: string;
  photo: string | null;
  ml: number | null;
  /** Price actually charged per unit (sale price if valid). */
  unitPrice: number;
  /** Normal price per unit. */
  regularPrice: number;
  onSale: boolean;
  lineTotal: number;
  lowStock: boolean;
}

export type RemovalReason = "not_found" | "size_unavailable" | "sold_out" | "too_many_lines";

export interface RemovedLine {
  id: string;
  size: SizeKey;
  /** Name if we still know the product, otherwise the id. */
  label: string;
  reason: RemovalReason;
}

export interface AdjustedLine {
  id: string;
  size: SizeKey;
  label: string;
  from: number;
  to: number;
}

export type DeliveryQuote =
  | {
      kind: "phnom_penh";
      /** Fee charged (0 when free). */
      fee: number;
      /** Normal fee before any free-delivery rule. */
      baseFee: number;
      free: boolean;
      /** "Add $X more for free delivery", or null when not applicable. */
      amountToFree: number | null;
    }
  | {
      kind: "province";
      /** Shown as "from $X, confirmed on Telegram". NOT added to the total. */
      fromFee: number;
    };

export interface PricedCart {
  lines: PricedLine[];
  removed: RemovedLine[];
  adjusted: AdjustedLine[];
  itemCount: number;
  subtotal: number;
  delivery: DeliveryQuote;
  /** Subtotal + Phnom Penh fee. For province, delivery is excluded (to be confirmed). */
  total: number;
}

const toCents = (usd: number) => Math.round(usd * 100);
const fromCents = (cents: number) => cents / 100;

export function priceCart(
  rawLines: readonly CartLine[],
  products: ReadonlyMap<string, CartProduct> | Readonly<Record<string, CartProduct>>,
  settings: Settings,
  area: DeliveryArea,
): PricedCart {
  const lookup = (id: string): CartProduct | undefined =>
    products instanceof Map ? products.get(id) : (products as Record<string, CartProduct>)[id];

  const lines: PricedLine[] = [];
  const removed: RemovedLine[] = [];
  const adjusted: AdjustedLine[] = [];
  const seen = new Map<string, PricedLine>();
  let subtotalCents = 0;

  for (const raw of rawLines) {
    const product = lookup(raw.id);
    if (!product) {
      removed.push({ id: raw.id, size: raw.size, label: raw.id, reason: "not_found" });
      continue;
    }
    const option = product.sizes.find((s) => s.size === raw.size);
    if (!option) {
      removed.push({ id: raw.id, size: raw.size, label: product.name, reason: "size_unavailable" });
      continue;
    }
    if (option.stock === "sold_out") {
      removed.push({ id: raw.id, size: raw.size, label: product.name, reason: "sold_out" });
      continue;
    }

    const key = `${raw.id}|${raw.size}`;
    const existing = seen.get(key);
    if (!existing && lines.length >= MAX_CART_LINES) {
      removed.push({ id: raw.id, size: raw.size, label: product.name, reason: "too_many_lines" });
      continue;
    }

    const requested = Math.floor(Number.isFinite(raw.qty) ? raw.qty : 1) + (existing?.qty ?? 0);
    const qty = Math.min(MAX_QTY_PER_LINE, Math.max(1, requested));
    if (qty !== requested) {
      adjusted.push({ id: raw.id, size: raw.size, label: product.name, from: requested, to: qty });
    }

    const unitCents = toCents(option.salePrice ?? option.price);
    const line: PricedLine = {
      id: product.id,
      size: option.size,
      qty,
      name: product.name,
      brand: product.brand,
      photo: product.photo,
      ml: option.ml,
      unitPrice: fromCents(unitCents),
      regularPrice: option.price,
      onSale: option.salePrice !== null,
      lineTotal: fromCents(unitCents * qty),
      lowStock: option.stock === "low",
    };

    if (existing) {
      subtotalCents -= toCents(existing.lineTotal);
      lines[lines.indexOf(existing)] = line;
    } else {
      lines.push(line);
    }
    seen.set(key, line);
    subtotalCents += unitCents * qty;
  }

  const subtotal = fromCents(subtotalCents);
  const itemCount = lines.reduce((n, l) => n + l.qty, 0);

  let delivery: DeliveryQuote;
  let totalCents = subtotalCents;

  if (area === "province") {
    delivery = { kind: "province", fromFee: settings.deliveryFeeProvinceFrom };
  } else {
    const baseFeeCents = toCents(settings.deliveryFeePhnomPenh);
    const threshold = settings.freeDeliveryOverPhnomPenh;
    const free =
      baseFeeCents === 0 ||
      (threshold !== null && (threshold === 0 || subtotalCents >= toCents(threshold)));
    const feeCents = lines.length === 0 || free ? 0 : baseFeeCents;
    const amountToFree =
      !free && threshold !== null && threshold > 0 && lines.length > 0
        ? fromCents(toCents(threshold) - subtotalCents)
        : null;
    delivery = {
      kind: "phnom_penh",
      fee: fromCents(feeCents),
      baseFee: settings.deliveryFeePhnomPenh,
      free: free && lines.length > 0,
      amountToFree,
    };
    totalCents += feeCents;
  }

  return { lines, removed, adjusted, itemCount, subtotal, delivery, total: fromCents(totalCents) };
}
