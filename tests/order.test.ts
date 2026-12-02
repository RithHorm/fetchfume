import { describe, expect, it } from "vitest";
import {
  buildOrderMessage, buildTelegramOrderUrl, FIELD_LIMITS, generateOrderNumber, TELEGRAM_MESSAGE_LIMIT, type CustomerDetails,
} from "@/lib/order";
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
    const box: CartProduct = {
      id: "box", name: "Santal Box", brand: "Maison", photo: null,
      sizes: [{ size: "full", price: 85, salePrice: null, stock: "in_stock", ml: 100 }],
    };
    const map = new Map([[p.id, p], [box.id, box]]);
    const cart = priceCart([{ id: "oud", size: "20", qty: 2 }, { id: "box", size: "full", qty: 1 }], map, settings, "phnom_penh");
    const msg = buildOrderMessage({ orderNumber: "FF-261126-AB2C", cart, customer });
    expect(msg).toBe(
      [
        "ORDER FF-261126-AB2C",
        "",
        "1. Noir Oud",
        "   20ml x2 @ $13.00 (sale, was $15.00) = $26.00",
        "2. Santal Box",
        "   Full box 100ml x1 @ $85.00 = $85.00",
        "",
        "Subtotal: $111.00",
        "Delivery: FREE",
        "TOTAL: $111.00",
        "Payment: ABA / KHQR transfer",
        "",
        "Name: Sok Dara",
        "Phone: 012 345 678",
        "Area: Phnom Penh",
        "Address: St 271, near the market",
      ].join("\n"),
    );
  });

  it("charges the Phnom Penh fee below the free-delivery threshold", () => {
    const p = product(1);
    const cheap: CartProduct = { ...p, sizes: [{ size: "10", price: 8, salePrice: null, stock: "in_stock", ml: 10 }] };
    const cart = priceCart([{ id: "p1", size: "10", qty: 1 }], new Map([[cheap.id, cheap]]), settings, "phnom_penh");
    const msg = buildOrderMessage({ orderNumber: "FF-261126-AAAA", cart, customer });
    expect(msg).toContain("Delivery: $1.50\nTOTAL: $9.50");
  });

  it("province orders: 'Delivery: TBC (from $X)' and the total is labelled excl. delivery", () => {
    const p = product(1);
    const cart = priceCart([{ id: "p1", size: "full", qty: 1 }], new Map([[p.id, p]]), settings, "province");
    const msg = buildOrderMessage({
      orderNumber: "FF-261126-AAAA", cart,
      customer: { ...customer, area: "province", provinceName: "Siem Reap", payment: "cod" },
    });
    expect(msg).toContain("Delivery: TBC (from $1.50)");
    expect(msg).toContain("TOTAL (excl. delivery): $9999.99");
    expect(msg).not.toMatch(/^TOTAL: /m);
    expect(msg).toContain("Area: Province - Siem Reap");
    expect(msg).toContain("Payment: Cash on delivery");
  });

  it("caps customer field lengths", () => {
    const p = product(1);
    const cart = priceCart([{ id: "p1", size: "10", qty: 1 }], new Map([[p.id, p]]), settings, "phnom_penh");
    const msg = buildOrderMessage({
      orderNumber: "FF-261126-AAAA", cart,
      customer: { ...customer, name: "X".repeat(500), phone: "9".repeat(500), address: "Y".repeat(5000) },
    });
    expect(msg).toContain(`Name: ${"X".repeat(FIELD_LIMITS.name)}\n`);
    expect(msg).toContain(`Phone: ${"9".repeat(FIELD_LIMITS.phone)}\n`);
    expect(msg.endsWith(`Address: ${"Y".repeat(FIELD_LIMITS.address)}`)).toBe(true);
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

describe("buildTelegramOrderUrl", () => {
  it("opens OUR chat with the message pre-typed, fully encoded", () => {
    const message = "ORDER FF-1\n1. Rose & Oud #2 = $8.00\nName: សុខ ដារ៉ា?";
    const { url, prefilled } = buildTelegramOrderUrl("fetchfume_only", message);
    expect(prefilled).toBe(true);
    expect(url).toBe(`https://t.me/fetchfume_only?text=${encodeURIComponent(message)}`);
    expect(url).toContain("%0A"); // newline
    expect(url).toContain("%26"); // &
    expect(url).toContain("%23"); // #
    expect(url.split("?text=")[1]).not.toMatch(/[\s&#?]/);
    expect(new URL(url).searchParams.get("text")).toBe(message);
  });

  it("never uses t.me/share/url", () => {
    const { url } = buildTelegramOrderUrl("fetchfume_only", "hello");
    expect(url).not.toContain("share");
    expect(new URL(url).hostname).toBe("t.me");
    expect(new URL(url).pathname).toBe("/fetchfume_only");
  });

  it("skips the text param when the link would exceed ~2000 characters", () => {
    const long = "A long line of text\n".repeat(120); // ~2400 chars before encoding
    expect(buildTelegramOrderUrl("fetchfume_only", long)).toEqual({ url: "https://t.me/fetchfume_only", prefilled: false });
    expect(buildTelegramOrderUrl("fetchfume_only", "short").prefilled).toBe(true);
    // Exactly at the limit is still allowed.
    const base = "https://t.me/fetchfume_only?text=".length;
    expect(buildTelegramOrderUrl("fetchfume_only", "a".repeat(2000 - base)).prefilled).toBe(true);
    expect(buildTelegramOrderUrl("fetchfume_only", "a".repeat(2001 - base)).prefilled).toBe(false);
  });

  it("falls back to the plain chat link if the text can't be encoded", () => {
    expect(buildTelegramOrderUrl("fetchfume_only", "bad \uD800 surrogate")).toEqual({ url: "https://t.me/fetchfume_only", prefilled: false });
  });

  it("rejects an invalid username", () => {
    expect(() => buildTelegramOrderUrl("evil.com/x", "hi")).toThrow();
    expect(() => buildTelegramOrderUrl("abc", "hi")).toThrow();
  });

  it("a typical 3-item order fits in the prefilled link", () => {
    const products = [1, 2, 3].map((i) => product(i, 30));
    const cart = priceCart(products.map((p) => ({ id: p.id, size: "10" as const, qty: 2 })), new Map(products.map((p) => [p.id, p])), settings, "phnom_penh");
    const msg = buildOrderMessage({ orderNumber: "FF-261126-AAAA", cart, customer: { ...customer, address: "House 12, St 271, Toul Kork, near the blue gate" } });
    expect(buildTelegramOrderUrl("fetchfume_only", msg).prefilled).toBe(true);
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
