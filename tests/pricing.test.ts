import { describe, expect, it } from "vitest";
import { MAX_CART_LINES, priceCart, type CartLine } from "@/lib/pricing";
import type { CartProduct, Settings } from "@/lib/types";

const products: CartProduct[] = [
  {
    id: "oud", name: "Oud", brand: "B", photo: null,
    sizes: [
      { size: "10", price: 8, salePrice: null, stock: "in_stock", ml: 10 },
      { size: "20", price: 15, salePrice: 12.5, stock: "in_stock", ml: 20 },
      { size: "30", price: 21, salePrice: null, stock: "sold_out", ml: 30 },
      { size: "full", price: 120, salePrice: null, stock: "low", ml: 100 },
    ],
  },
  {
    id: "citrus", name: "Citrus", brand: "C", photo: null,
    sizes: [{ size: "10", price: 4.1, salePrice: null, stock: "in_stock", ml: 10 }],
  },
];
const map = new Map(products.map((p) => [p.id, p]));

const settings = (over: Partial<Settings> = {}): Settings => ({
  deliveryFeePhnomPenh: 1.5,
  freeDeliveryOverPhnomPenh: 30,
  deliveryFeeProvinceFrom: 2,
  ...over,
});

describe("priceCart: items", () => {
  it("uses the sale price when present and reports it", () => {
    const r = priceCart([{ id: "oud", size: "20", qty: 2 }], map, settings(), "phnom_penh");
    expect(r.lines[0]).toMatchObject({ unitPrice: 12.5, regularPrice: 15, onSale: true, lineTotal: 25 });
    expect(r.subtotal).toBe(25);
  });

  it("uses the normal price without a sale", () => {
    const r = priceCart([{ id: "oud", size: "10", qty: 3 }], map, settings(), "phnom_penh");
    expect(r.lines[0]).toMatchObject({ unitPrice: 8, onSale: false, lineTotal: 24 });
  });

  it("avoids floating point errors (cents arithmetic)", () => {
    const r = priceCart([{ id: "citrus", size: "10", qty: 3 }], map, settings({ freeDeliveryOverPhnomPenh: null }), "phnom_penh");
    expect(r.subtotal).toBe(12.3);
    expect(r.total).toBe(13.8);
  });

  it("removes sold-out sizes, missing sizes and unknown products", () => {
    const lines: CartLine[] = [
      { id: "oud", size: "30", qty: 1 }, // sold out
      { id: "citrus", size: "20", qty: 1 }, // size not offered
      { id: "gone", size: "10", qty: 1 }, // product removed / inactive
      { id: "oud", size: "full", qty: 1 }, // low stock is still sellable
    ];
    const r = priceCart(lines, map, settings(), "phnom_penh");
    expect(r.removed.map((x) => x.reason)).toEqual(["sold_out", "size_unavailable", "not_found"]);
    expect(r.lines).toHaveLength(1);
    expect(r.lines[0]).toMatchObject({ size: "full", lowStock: true });
  });

  it("prices a full-box-only product (no decants)", () => {
    const box: CartProduct = {
      id: "box", name: "Box", brand: "B", photo: null,
      sizes: [{ size: "full", price: 85, salePrice: 79.5, stock: "in_stock", ml: 100 }],
    };
    const r = priceCart([{ id: "box", size: "full", qty: 2 }, { id: "box", size: "10", qty: 1 }], new Map([[box.id, box]]), settings(), "phnom_penh");
    expect(r.lines).toEqual([expect.objectContaining({ size: "full", ml: 100, unitPrice: 79.5, regularPrice: 85, onSale: true, lineTotal: 159 })]);
    expect(r.removed).toEqual([expect.objectContaining({ size: "10", reason: "size_unavailable" })]);
    expect(r.delivery).toMatchObject({ free: true, fee: 0 });
    expect(r.total).toBe(159);
  });

  it("caps quantity at 10 per line and merges duplicate lines", () => {
    const r = priceCart(
      [{ id: "oud", size: "10", qty: 7 }, { id: "oud", size: "10", qty: 6 }],
      map, settings(), "phnom_penh",
    );
    expect(r.lines).toHaveLength(1);
    expect(r.lines[0]?.qty).toBe(10);
    expect(r.subtotal).toBe(80);
    expect(r.adjusted).toEqual([expect.objectContaining({ from: 13, to: 10 })]);
  });

  it("raises zero/negative/NaN quantities to 1", () => {
    const r = priceCart([{ id: "oud", size: "10", qty: 0 }, { id: "citrus", size: "10", qty: Number.NaN }], map, settings(), "phnom_penh");
    expect(r.lines.map((l) => l.qty)).toEqual([1, 1]);
  });

  it("limits the number of different lines", () => {
    const many = Array.from({ length: MAX_CART_LINES + 3 }, (_, i) => ({
      id: `p${i}`, name: `P${i}`, brand: "", photo: null,
      sizes: [{ size: "10" as const, price: 1, salePrice: null, stock: "in_stock" as const, ml: 10 }],
    }));
    const m = new Map(many.map((p) => [p.id, p]));
    const r = priceCart(many.map((p) => ({ id: p.id, size: "10" as const, qty: 1 })), m, settings(), "phnom_penh");
    expect(r.lines).toHaveLength(MAX_CART_LINES);
    expect(r.removed.filter((x) => x.reason === "too_many_lines")).toHaveLength(3);
  });
});

describe("priceCart: delivery", () => {
  const line = (qty: number): CartLine[] => [{ id: "oud", size: "10", qty }]; // $8 each

  it("charges the Phnom Penh fee below the threshold and says how much is missing", () => {
    const r = priceCart(line(2), map, settings(), "phnom_penh"); // $16
    expect(r.delivery).toEqual({ kind: "phnom_penh", fee: 1.5, baseFee: 1.5, free: false, amountToFree: 14 });
    expect(r.total).toBe(17.5);
  });

  it("is free when the subtotal reaches the threshold exactly", () => {
    const r = priceCart([{ id: "oud", size: "20", qty: 2 }, { id: "oud", size: "10", qty: 1 }, ...[]], map, settings({ freeDeliveryOverPhnomPenh: 33 }), "phnom_penh"); // 25 + 8 = 33
    expect(r.subtotal).toBe(33);
    expect(r.delivery).toMatchObject({ free: true, fee: 0, amountToFree: null });
    expect(r.total).toBe(33);
  });

  it("threshold uses the subtotal AFTER sale prices", () => {
    // 3 x 20ml: normal 45, sale 37.50 -> below a $40 threshold
    const r = priceCart([{ id: "oud", size: "20", qty: 3 }], map, settings({ freeDeliveryOverPhnomPenh: 40 }), "phnom_penh");
    expect(r.subtotal).toBe(37.5);
    expect(r.delivery).toMatchObject({ free: false, amountToFree: 2.5 });
  });

  it("threshold 0 = free delivery for everyone", () => {
    const r = priceCart(line(1), map, settings({ freeDeliveryOverPhnomPenh: 0 }), "phnom_penh");
    expect(r.delivery).toMatchObject({ free: true, fee: 0, amountToFree: null });
    expect(r.total).toBe(8);
  });

  it("empty threshold (null) = never free", () => {
    const r = priceCart(line(10), map, settings({ freeDeliveryOverPhnomPenh: null }), "phnom_penh"); // $80
    expect(r.delivery).toMatchObject({ free: false, fee: 1.5, amountToFree: null });
    expect(r.total).toBe(81.5);
  });

  it("province: shows 'from' fee and does NOT add it to the total", () => {
    const r = priceCart(line(2), map, settings(), "province");
    expect(r.delivery).toEqual({ kind: "province", fromFee: 2 });
    expect(r.total).toBe(16);
  });

  it("an empty cart has no delivery fee", () => {
    const r = priceCart([], map, settings(), "phnom_penh");
    expect(r.total).toBe(0);
    expect(r.delivery).toMatchObject({ fee: 0, free: false, amountToFree: null });
  });
});
