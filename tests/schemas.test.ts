import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { csvToRecords, parseCsv } from "@/data/csv";
import { parseProductRow, PRODUCT_COLUMNS } from "@/data/schemas";

/** A complete Products row with every column empty, plus overrides. */
function row(over: Record<string, string>): Record<string, string> {
  const base = Object.fromEntries(PRODUCT_COLUMNS.map((c) => [c, ""]));
  return { ...base, id: "test-perfume", active: "TRUE", name: "Test Perfume", ...over };
}

function parse(over: Record<string, string>) {
  const warnings: string[] = [];
  const result = parseProductRow(row(over), (m) => warnings.push(m));
  return { result, warnings };
}

describe("parseProductRow: full box", () => {
  it("keeps decants AND the full box (price, ml and its own stock)", () => {
    const { result, warnings } = parse({
      price_10: "8", price_20: "15", price_30: "21", price_full: "120", full_ml: "100",
      stock_decant: "in_stock", stock_full: "low",
    });
    expect(warnings).toEqual([]);
    expect(result?.product.sizes).toEqual([
      { size: "10", price: 8, salePrice: null, stock: "in_stock", ml: 10 },
      { size: "20", price: 15, salePrice: null, stock: "in_stock", ml: 20 },
      { size: "30", price: 21, salePrice: null, stock: "in_stock", ml: 30 },
      { size: "full", price: 120, salePrice: null, stock: "low", ml: 100 },
    ]);
  });

  it("accepts a product sold as a full box only (no decant prices)", () => {
    const { result, warnings } = parse({ price_full: "$85.00", full_ml: "100", sale_full: "79" });
    expect(warnings).toEqual([]);
    expect(result).not.toBeNull();
    expect(result?.product.sizes).toEqual([{ size: "full", price: 85, salePrice: 79, stock: "in_stock", ml: 100 }]);
  });

  it("keeps a full box with a missing/invalid full_ml (shown as just 'Full box')", () => {
    const { result, warnings } = parse({ price_full: "60", full_ml: "100ml" });
    expect(result?.product.sizes).toEqual([{ size: "full", price: 60, salePrice: null, stock: "in_stock", ml: null }]);
    expect(warnings.some((w) => w.includes("full_ml"))).toBe(true);
  });
});

describe("sample-data/products.csv", () => {
  const text = readFileSync(path.join(process.cwd(), "sample-data", "products.csv"), "utf8");
  const { records } = csvToRecords(parseCsv(text));
  const parsed = records.map((r) => ({ raw: r.data, row: parseProductRow(r.data, () => {}) }));

  it("every row with price_full produces a full-box size", () => {
    const withFull = parsed.filter((p) => p.raw.price_full);
    expect(withFull.length).toBeGreaterThanOrEqual(3);
    for (const p of withFull) {
      expect(p.row?.product.sizes.some((s) => s.size === "full")).toBe(true);
    }
  });

  it("includes a decants + full box product and a full-box-only product", () => {
    const oud = parsed.find((p) => p.raw.id === "sample-noir-oud")?.row?.product;
    expect(oud?.sizes.map((s) => s.size)).toEqual(["10", "20", "30", "full"]);
    expect(oud?.sizes.at(-1)).toMatchObject({ price: 120, ml: 100 });

    const box = parsed.find((p) => p.raw.id === "sample-santal-box")?.row?.product;
    expect(box?.sizes).toEqual([{ size: "full", price: 85, salePrice: null, stock: "in_stock", ml: 100 }]);
  });
});
