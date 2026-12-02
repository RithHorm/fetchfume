import { describe, expect, it } from "vitest";
import { buildOrderMessage, FIELD_LIMITS, generateOrderNumber, TELEGRAM_MESSAGE_LIMIT, type CustomerDetails } from "@/lib/order";
import { normalizeCambodianPhone } from "@/lib/phone";
import { MAX_CART_LINES, MAX_QTY_PER_LINE, priceCart } from "@/lib/pricing";
import type { CartProduct, Settings } from "@/lib/types";

const settings: Settings = { deliveryFeePhnomPenh: 1.5, freeDeliveryOverPhnomPenh: 30, deliveryFeeProvinceFrom: 1.5 };
const customer: CustomerDetails = {
  name: "Sok Dara", phone: "012 345 678", area: "phnom_penh", address: "St 271, near the market", payment: "aba",
};

function product(i: number, nameLength = 20): CartProduct {
  return {
    id: `p${i}`, name: "N".repeat(nameLength), brand: "B".repeat(80), photo: null,
    sizes: [
      { size: "10", price: 9999.99, salePrice: 8888.88, stock: "in_stock", ml: 10 },
      { size: "full", price: 9999.99, salePrice: null, stock: "in_stock", ml: 1000 },
    ],
  };
}

describe("generateOrderNumber", () => {
  it("has the format FF-YYMMDD-XXXX using the Phnom Penh date", () => {
    // 2026-11-26 20:00 UTC is already 2026-11-27 in Phnom Penh (UTC+7)
    const n = generateOrderNumber(new Date("2026-11-26T20:00:00Z"));
    expect(n).toMatch(/^FF-261127-[2-9A-HJ-NP-Z]{4}$/);
  });

  it("uses the injected random source", () => {
    const fixed = (b: Uint8Array) => b.fill(0);
    expect(generateOrderNumber(new Date("2026-01-05T00:00:00Z"), fixed)).toBe("FF-260105-2222");
  });

  it("is random between calls", () => {
    const set = new Set(Array.from({ length: 50 }, () => generateOrderNumber()));
    expect(set.size).toBeGreaterThan(45);
  });
});

describe("buildOrderMessage", () => {
  it("contains order number, items, sale note, totals, payment and customer details", () => {
    const p: CartProduct = {
      id: "oud", name: "Noir Oud", brand: "Maison", photo: null,
      sizes: [{ size: "20", price: 15, salePrice: 13, stock: "in_stock", ml: 20 }],
    };
    const cart = priceCart([{ id: "oud", size: "20", qty: 2 }], new Map([[p.id, p]]), settings, "phnom_penh");
    const msg = buildOrderMessage({ orderNumber: "FF-261126-AB2C", cart, customer, now: new Date("2026-11-26T03:00:00Z") });
    expect(msg).toContain("NEW ORDER FF-261126-AB2C");
    expect(msg).toContain("Date: 2026-11-26 10:00 (Phnom Penh)");
    expect(msg).toContain("1. Noir Oud - Maison");
    expect(msg).toContain("20ml x 2 @ $13.00 (sale, was $15.00) = $26.00");
    expect(msg).toContain("Subtotal: $26.00");
    expect(msg).toContain("Delivery (Phnom Penh): $1.50");
    expect(msg).toContain("TOTAL: $27.50");
    expect(msg).toContain("Payment: ABA / KHQR transfer");
    expect(msg).toContain("Phone: 012 345 678");
  });

  it("province orders say delivery is to be confirmed and exclude it from the total", () => {
    const p = product(1);
    const cart = priceCart([{ id: "p1", size: "full", qty: 1 }], new Map([[p.id, p]]), settings, "province");
    const msg = buildOrderMessage({
      orderNumber: "FF-261126-AAAA", cart,
      customer: { ...customer, area: "province", provinceName: "Siem Reap", payment: "cod" },
    });
    expect(msg).toContain("Delivery (province): to be confirmed (from $1.50)");
    expect(msg).toContain("TOTAL (excl. delivery): $9999.99");
    expect(msg).toContain("Area: Province - Siem Reap");
    expect(msg).toContain("Payment: Cash on delivery");
  });

  it("strips control characters from customer input", () => {
    const p = product(1);
    const cart = priceCart([{ id: "p1", size: "10", qty: 1 }], new Map([[p.id, p]]), settings, "phnom_penh");
    const msg = buildOrderMessage({
      orderNumber: "FF-261126-AAAA", cart,
      customer: { ...customer, name: "Evil\u0000‮ Name\nInjected: line", address: "A\u0007B" },
    });
    expect(msg).toContain("Name: Evil Name Injected: line");
    expect(msg).toContain("AB");
    // eslint-disable-next-line no-control-regex
    expect(msg).not.toMatch(/[\u0000-\u0008\u000B-\u001F‮]/);
  });

  it("stays under Telegram's 4096-character limit with a maximal cart and maximal fields", () => {
    const products = Array.from({ length: MAX_CART_LINES }, (_, i) => product(i, 120));
    const map = new Map(products.map((p) => [p.id, p]));
    const lines = products.flatMap((p) => [{ id: p.id, size: "10" as const, qty: MAX_QTY_PER_LINE }]);
    const cart = priceCart(lines, map, settings, "province");
    expect(cart.lines).toHaveLength(MAX_CART_LINES);
    const msg = buildOrderMessage({
      orderNumber: "FF-261126-AAAA",
      cart,
      customer: {
        name: "N".repeat(500), phone: "0".repeat(100), area: "province", provinceName: "P".repeat(500),
        address: "A".repeat(FIELD_LIMITS.address * 5), payment: "aba",
      },
    });
    expect(msg.length).toBeLessThanOrEqual(TELEGRAM_MESSAGE_LIMIT);
    expect(msg).toContain("TOTAL (excl. delivery)"); // not cut off by the safety truncation
  });

  it("hard-truncates as a last resort if input somehow exceeds the limit", () => {
    // Bypass the cart line limit on purpose to exercise the safety net.
    const products = Array.from({ length: 60 }, (_, i) => product(i, 120));
    const fakeCart = priceCart([], new Map(), settings, "phnom_penh");
    const big = { ...fakeCart, lines: products.map((p) => ({
      id: p.id, size: "10" as const, qty: 10, name: p.name, brand: p.brand, photo: null, ml: 10,
      unitPrice: 8888.88, regularPrice: 9999.99, onSale: true, lineTotal: 88888.8, lowStock: false,
    })) };
    const msg = buildOrderMessage({ orderNumber: "FF-261126-AAAA", cart: big, customer });
    expect(msg.length).toBeLessThanOrEqual(TELEGRAM_MESSAGE_LIMIT);
    expect(msg.endsWith("…(message shortened)")).toBe(true);
  });
});

describe("normalizeCambodianPhone", () => {
  it.each([
    ["012345678", "012 345 678"],
    ["012 345 678", "012 345 678"],
    ["096-123-4567", "096 123 4567"],
    ["+855 12 345 678", "012 345 678"],
    ["+85512345678", "012 345 678"],
    ["855 96 123 4567", "096 123 4567"],
    ["(+855) 012 345 678", "012 345 678"],
  ])("accepts %s", (input, expected) => {
    expect(normalizeCambodianPhone(input)).toBe(expected);
  });

  it.each(["", "12345678", "0012345678", "01234567", "01234567890", "abc", "+66 81 234 5678", "012 345 67a"])(
    "rejects %j",
    (input) => {
      expect(normalizeCambodianPhone(input)).toBeNull();
    },
  );
});
