import "server-only";
import { cache } from "react";
import type { CartProduct, Product } from "@/lib/types";
import { csvToRecords, parseCsv } from "./csv";
import { parseProductRow, PRODUCT_COLUMNS, type ParsedProduct } from "./schemas";
import { DataError, loadCsv, sheetWarn } from "./source";

const REQUIRED_COLUMNS = ["id", "active", "name"] as const;

/** All active, valid products in display order. Throws DataError if the Sheet is unusable. */
export const getProducts = cache(async (): Promise<Product[]> => {
  const { headers, records } = csvToRecords(parseCsv(await loadCsv("products")));

  const missing = REQUIRED_COLUMNS.filter((c) => !headers.includes(c));
  if (missing.length) throw new DataError(`Products tab is missing column(s): ${missing.join(", ")}`);
  for (const col of PRODUCT_COLUMNS) {
    if (!headers.includes(col)) sheetWarn("products", null, `column "${col}" not found, treated as empty`);
  }

  const parsed: ParsedProduct[] = [];
  const seen = new Set<string>();
  for (const { rowNumber, data } of records) {
    const row = parseProductRow(data, (m) => sheetWarn("products", rowNumber, m));
    if (!row) continue;
    if (seen.has(row.product.id)) {
      sheetWarn("products", rowNumber, `duplicate id "${row.product.id}", row skipped`);
      continue;
    }
    seen.add(row.product.id);
    parsed.push(row);
  }

  // No valid rows at all means something is wrong with the Sheet: refuse to publish an empty shop.
  if (parsed.length === 0) throw new DataError("Products tab has no valid rows.");

  return parsed
    .filter((p) => p.active)
    .sort((a, b) => {
      if (a.sortOrder !== null && b.sortOrder !== null && a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
      if (a.sortOrder !== null && b.sortOrder === null) return -1;
      if (a.sortOrder === null && b.sortOrder !== null) return 1;
      return a.product.name.localeCompare(b.product.name, "en");
    })
    .map((p) => p.product);
});

export async function getProduct(id: string): Promise<Product | null> {
  const products = await getProducts();
  return products.find((p) => p.id === id) ?? null;
}

/** Minimal data the cart needs to price items on any page. */
export async function getCartProducts(): Promise<CartProduct[]> {
  const products = await getProducts();
  return products.map(({ id, name, brand, photo, sizes }) => ({ id, name, brand, photo, sizes }));
}
