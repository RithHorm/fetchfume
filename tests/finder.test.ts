import { describe, expect, it } from "vitest";
import { findScents, inBudget } from "@/lib/finder";
import type { Product, SizeOption } from "@/lib/types";

type F = Pick<Product, "id" | "occasions" | "scentTypes" | "sizes" | "badges">;
const ten = (price: number, stock: SizeOption["stock"] = "in_stock"): SizeOption[] => [{ size: "10", price, salePrice: null, stock, ml: 10 }];
const p = (id: string, over: Partial<F>): F => ({ id, occasions: [], scentTypes: [], sizes: ten(5), badges: [], ...over });

const products: F[] = [
  p("citrus", { occasions: ["school", "work"], scentTypes: ["citrus", "fresh"], sizes: ten(4) }),
  p("oud", { occasions: ["date_night", "special"], scentTypes: ["oud", "woody", "spicy"], sizes: ten(8), badges: ["bestseller"] }),
  p("rose", { occasions: ["date_night", "work"], scentTypes: ["floral", "sweet"], sizes: ten(9) }),
  p("amber", { occasions: ["clubbing", "date_night"], scentTypes: ["amber", "sweet", "spicy"], sizes: ten(5) }),
  p("vanilla", { occasions: ["versatile"], scentTypes: ["gourmand", "sweet"], sizes: ten(5, "sold_out") }),
  p("box", { occasions: ["work", "special"], scentTypes: ["woody"], sizes: [{ size: "full", price: 85, salePrice: null, stock: "in_stock", ml: 100 }] }),
];
const ids = (r: F[]) => r.map((x) => x.id);

describe("inBudget (price per 10ml)", () => {
  it("uses inclusive upper bounds", () => {
    expect(inBudget(5, "low")).toBe(true);
    expect(inBudget(5.01, "low")).toBe(false);
    expect(inBudget(5.01, "mid")).toBe(true);
    expect(inBudget(8, "mid")).toBe(true);
    expect(inBudget(8.5, "high")).toBe(true);
    expect(inBudget(null, "low")).toBe(false);
    expect(inBudget(null, "any")).toBe(true);
  });
});

describe("findScents", () => {
  it("always returns 3 suggestions when at least 3 products are available", () => {
    expect(findScents(products, { occasion: "school", vibe: "woody", budget: "high" })).toHaveLength(3);
  });

  it("ranks occasion + vibe + budget matches first", () => {
    expect(ids(findScents(products, { occasion: "work", vibe: "fresh", budget: "low" }))[0]).toBe("citrus");
    expect(ids(findScents(products, { occasion: "date_night", vibe: "woody", budget: "mid" }))[0]).toBe("oud");
    expect(ids(findScents(products, { occasion: "clubbing", vibe: "sweet", budget: "low" }))[0]).toBe("amber");
  });

  it("normalises full-box-only prices to 10ml for the budget", () => {
    // 85 / 100ml * 10 = 8.50 -> "high"
    expect(ids(findScents(products, { occasion: "special", vibe: "woody", budget: "high" })).slice(0, 2)).toEqual(["box", "oud"]);
  });

  it("never suggests sold-out products", () => {
    const r = findScents(products, { occasion: "versatile", vibe: "sweet", budget: "any" }, 10);
    expect(ids(r)).not.toContain("vanilla");
  });

  it("returns fewer only when fewer products are available", () => {
    expect(findScents(products.slice(0, 2), { occasion: "work", vibe: "fresh", budget: "any" })).toHaveLength(2);
    expect(findScents([], { occasion: "work", vibe: "fresh", budget: "any" })).toEqual([]);
  });
});
