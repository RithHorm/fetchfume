import { describe, expect, it } from "vitest";
import {
  applyChip, applyFilters, chipKey, countActive, countSheetFilters, EMPTY_FILTERS, filtersToQuery, isChipOn,
  parseFilters, SHOP_CHIPS, type Filters,
} from "@/lib/filters";
import type { Product } from "@/lib/types";

const q = (s: string) => parseFilters(new URLSearchParams(s));

type P = Pick<Product, "name" | "brand" | "inspiredBy" | "notes" | "occasions" | "type" | "gender" | "sizes" | "badges"> & { id: string };
const make = (id: string, over: Partial<P>): P => ({
  id, name: id, brand: "Brand", inspiredBy: "", notes: { top: [], heart: [], base: [] }, occasions: [], type: null,
  gender: null, badges: [], sizes: [{ size: "10", price: 5, salePrice: null, stock: "in_stock", ml: 10 }], ...over,
});
const products: P[] = [
  make("oud", { type: "designer", gender: "men", badges: ["bestseller"], occasions: ["date_night"], brand: "Maison",
    sizes: [{ size: "10", price: 8, salePrice: null, stock: "in_stock", ml: 10 }, { size: "full", price: 120, salePrice: null, stock: "low", ml: 100 }] }),
  make("citrus", { type: "clone", gender: "unisex", badges: ["new"], occasions: ["school", "work"], notes: { top: ["Bergamot"], heart: [], base: [] } }),
  make("amber", { type: "clone", gender: "men", badges: ["bestseller", "new"], occasions: ["clubbing"],
    sizes: [{ size: "30", price: 12, salePrice: 10, stock: "in_stock", ml: 30 }] }),
  make("box", { type: "designer", gender: "unisex", occasions: ["work"], brand: "Maison",
    sizes: [{ size: "full", price: 85, salePrice: null, stock: "in_stock", ml: 100 }] }),
];
const ids = (f: Filters) => applyFilters(products, f).map((p) => p.id);

describe("URL params", () => {
  it("round-trips every filter through the query string", () => {
    const f: Filters = { q: "oud", occasions: ["work", "date_night"], type: "clone", brand: "Maison", gender: "men", min: 2, max: 9.5, tag: "sale" };
    expect(filtersToQuery(f)).toBe("?q=oud&tag=sale&occasion=work%2Cdate_night&type=clone&brand=Maison&gender=men&min=2&max=9.5");
    expect(parseFilters(new URLSearchParams(filtersToQuery(f)))).toEqual(f);
  });

  it("ignores unknown or malicious values", () => {
    expect(q("tag=evil&type=fake&gender=x&occasion=school,nope&min=-1&max=abc")).toEqual({ ...EMPTY_FILTERS, occasions: ["school"] });
  });

  it("empty filters produce no query string", () => {
    expect(filtersToQuery(EMPTY_FILTERS)).toBe("");
  });
});

describe("shop chips", () => {
  const chip = (key: string) => SHOP_CHIPS.find((c) => chipKey(c) === key)!;

  it("has All · Best sellers · New · Sale · Designer · Clone · every occasion, in order", () => {
    expect(SHOP_CHIPS.map(chipKey)).toEqual([
      "all", "tag:bestseller", "tag:new", "tag:sale", "type:designer", "type:clone",
      "occasion:school", "occasion:work", "occasion:date_night", "occasion:clubbing", "occasion:special", "occasion:versatile",
    ]);
  });

  it("All is on only when no tag/type/occasion is set", () => {
    expect(isChipOn(EMPTY_FILTERS, chip("all"))).toBe(true);
    expect(isChipOn({ ...EMPTY_FILTERS, brand: "Maison" }, chip("all"))).toBe(true);
    expect(isChipOn({ ...EMPTY_FILTERS, tag: "new" }, chip("all"))).toBe(false);
  });

  it("Best sellers / New / Sale toggle a single tag", () => {
    let f = applyChip(EMPTY_FILTERS, chip("tag:bestseller"));
    expect(f.tag).toBe("bestseller");
    expect(ids(f)).toEqual(["oud", "amber"]);
    f = applyChip(f, chip("tag:new"));
    expect(f.tag).toBe("new");
    expect(ids(f)).toEqual(["citrus", "amber"]);
    f = applyChip(f, chip("tag:sale"));
    expect(ids(f)).toEqual(["amber"]);
    f = applyChip(f, chip("tag:sale"));
    expect(f.tag).toBeNull();
  });

  it("Designer / Clone toggle the type", () => {
    const f = applyChip(EMPTY_FILTERS, chip("type:designer"));
    expect(ids(f)).toEqual(["oud", "box"]);
    expect(isChipOn(f, chip("type:designer"))).toBe(true);
    expect(ids(applyChip(f, chip("type:clone")))).toEqual(["citrus", "amber"]);
    expect(applyChip(f, chip("type:designer")).type).toBeNull();
  });

  it("occasion chips toggle in a list (any match)", () => {
    let f = applyChip(EMPTY_FILTERS, chip("occasion:work"));
    f = applyChip(f, chip("occasion:clubbing"));
    expect(f.occasions).toEqual(["work", "clubbing"]);
    expect(ids(f)).toEqual(["citrus", "amber", "box"]);
    f = applyChip(f, chip("occasion:work"));
    expect(f.occasions).toEqual(["clubbing"]);
  });

  it("All clears chip filters but keeps search and Filters-sheet values", () => {
    const f: Filters = { ...EMPTY_FILTERS, q: "x", tag: "sale", type: "clone", occasions: ["work"], brand: "Maison", gender: "men", min: 1, max: 2 };
    expect(applyChip(f, chip("all"))).toEqual({ ...f, tag: null, type: null, occasions: [] });
  });
});

describe("Filters sheet: brand, gender, price range", () => {
  it("filters by brand and gender", () => {
    expect(ids({ ...EMPTY_FILTERS, brand: "Maison" })).toEqual(["oud", "box"]);
    expect(ids({ ...EMPTY_FILTERS, gender: "men" })).toEqual(["oud", "amber"]);
    expect(countSheetFilters({ ...EMPTY_FILTERS, brand: "Maison", gender: "men", min: 1 })).toBe(3);
  });

  it("price range uses the cheapest available price (after sale)", () => {
    expect(ids({ ...EMPTY_FILTERS, max: 10 })).toEqual(["oud", "citrus", "amber"]);
    expect(ids({ ...EMPTY_FILTERS, min: 9 })).toEqual(["amber", "box"]);
    expect(ids({ ...EMPTY_FILTERS, min: 80, max: 90 })).toEqual(["box"]);
  });

  it("search matches name, brand and notes; combines with other filters", () => {
    expect(ids({ ...EMPTY_FILTERS, q: "bergamot" })).toEqual(["citrus"]);
    expect(ids({ ...EMPTY_FILTERS, q: "maison", type: "designer", occasions: ["work"] })).toEqual(["box"]);
    expect(countActive({ ...EMPTY_FILTERS, tag: "new", occasions: ["work", "school"] })).toBe(3);
  });
});
