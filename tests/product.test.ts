import { describe, expect, it } from "vitest";
import { compactSizeLabel, fromPrice, pricePer10ml, priceRows, relatedProducts } from "@/lib/product";
import type { Occasion, Product, SizeOption } from "@/lib/types";

const decantsAndBox: Pick<Product, "sizes"> = {
  sizes: [
    { size: "10", price: 8, salePrice: null, stock: "in_stock", ml: 10 },
    { size: "20", price: 15, salePrice: 13, stock: "in_stock", ml: 20 },
    { size: "30", price: 21, salePrice: null, stock: "sold_out", ml: 30 },
    { size: "full", price: 120, salePrice: null, stock: "low", ml: 100 },
  ],
};
const boxOnly: Pick<Product, "sizes"> = {
  sizes: [{ size: "full", price: 85, salePrice: null, stock: "in_stock", ml: 100 }],
};

describe("priceRows (card / product price table)", () => {
  it("lists EVERY size including the full box, with sale and sold-out info", () => {
    expect(priceRows(decantsAndBox)).toEqual([
      { size: "10", ml: 10, label: "10ML", price: 8, regular: null, soldOut: false },
      { size: "20", ml: 20, label: "20ML", price: 13, regular: 15, soldOut: false },
      { size: "30", ml: 30, label: "30ML", price: 21, regular: null, soldOut: true },
      { size: "full", ml: 100, label: "BOX 100ML", price: 120, regular: null, soldOut: false },
    ]);
  });

  it("shows the single full-box row for a full-box-only product", () => {
    expect(priceRows(boxOnly)).toEqual([
      { size: "full", ml: 100, label: "BOX 100ML", price: 85, regular: null, soldOut: false },
    ]);
    expect(fromPrice(boxOnly)).toEqual({ price: 85, regular: null });
  });

  it("orders sizes 10/20/30/full regardless of input order", () => {
    const shuffled = { sizes: [...decantsAndBox.sizes].reverse() };
    expect(priceRows(shuffled).map((r) => r.size)).toEqual(["10", "20", "30", "full"]);
  });

  it("labels a full box without ml as BOX", () => {
    expect(compactSizeLabel("full", null)).toBe("BOX");
    expect(compactSizeLabel("full", 90)).toBe("BOX 90ML");
  });
});

describe("pricePer10ml", () => {
  it("uses the 10ml price when offered", () => {
    expect(pricePer10ml(decantsAndBox)).toBe(8);
  });
  it("scales the cheapest size to 10ml otherwise", () => {
    expect(pricePer10ml(boxOnly)).toBe(8.5);
  });
});

describe("relatedProducts", () => {
  const size = (stock: SizeOption["stock"]): SizeOption[] => [{ size: "10", price: 5, salePrice: null, stock, ml: 10 }];
  const p = (id: string, occasions: Occasion[], stock: SizeOption["stock"] = "in_stock") => ({ id, occasions, sizes: size(stock) });
  const all = [
    p("a", ["work"]),
    p("b", ["school"]),
    p("c", ["work", "date_night"], "sold_out"),
    p("d", ["date_night"]),
    p("e", ["work"]),
  ];

  it("returns products sharing an occasion, excluding itself, available first", () => {
    expect(relatedProducts(p("a", ["work", "date_night"]), all).map((x) => x.id)).toEqual(["d", "e", "c"]);
  });

  it("respects the limit", () => {
    expect(relatedProducts(p("x", ["work", "date_night"]), all, 2).map((x) => x.id)).toEqual(["a", "d"]);
  });
});
