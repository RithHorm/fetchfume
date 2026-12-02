/** Catalog filters <-> URL query params, and the filtering itself. Pure. */
import { fromPrice, isOnSale } from "./product";
import {
  BADGES, GENDERS, OCCASIONS, PRODUCT_TYPES,
  type Badge, type Gender, type Occasion, type Product, type ProductType,
} from "./types";

export type FilterTag = "sale" | Badge;
const TAGS: readonly FilterTag[] = ["sale", ...BADGES];

export interface Filters {
  q: string;
  occasions: Occasion[];
  type: ProductType | null;
  brand: string | null;
  gender: Gender | null;
  min: number | null;
  max: number | null;
  tag: FilterTag | null;
}

export const EMPTY_FILTERS: Filters = {
  q: "", occasions: [], type: null, brand: null, gender: null, min: null, max: null, tag: null,
};

function oneOf<T extends string>(list: readonly T[], value: string | null): T | null {
  return value && (list as readonly string[]).includes(value) ? (value as T) : null;
}

function num(value: string | null): number | null {
  if (!value) return null;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 && n < 100000 ? n : null;
}

interface ParamsLike {
  get(name: string): string | null;
  getAll(name: string): string[];
}

export function parseFilters(params: ParamsLike): Filters {
  const occasions = params
    .getAll("occasion")
    .flatMap((v) => v.split(","))
    .map((v) => v.trim())
    .filter((v): v is Occasion => (OCCASIONS as readonly string[]).includes(v));
  return {
    q: (params.get("q") ?? "").slice(0, 80),
    occasions: [...new Set(occasions)],
    type: oneOf(PRODUCT_TYPES, params.get("type")),
    brand: params.get("brand")?.slice(0, 80) || null,
    gender: oneOf(GENDERS, params.get("gender")),
    min: num(params.get("min")),
    max: num(params.get("max")),
    tag: oneOf(TAGS, params.get("tag")),
  };
}

export function filtersToQuery(f: Filters): string {
  const p = new URLSearchParams();
  if (f.q.trim()) p.set("q", f.q.trim());
  if (f.tag) p.set("tag", f.tag);
  if (f.occasions.length) p.set("occasion", f.occasions.join(","));
  if (f.type) p.set("type", f.type);
  if (f.brand) p.set("brand", f.brand);
  if (f.gender) p.set("gender", f.gender);
  if (f.min !== null) p.set("min", String(f.min));
  if (f.max !== null) p.set("max", String(f.max));
  const s = p.toString();
  return s ? `?${s}` : "";
}

export function countActive(f: Filters): number {
  return (
    f.occasions.length +
    (f.type ? 1 : 0) + (f.brand ? 1 : 0) + (f.gender ? 1 : 0) +
    (f.min !== null || f.max !== null ? 1 : 0) + (f.tag ? 1 : 0)
  );
}

// ---------- quick-filter chips (sticky shop bar) ----------

export type Chip =
  | { kind: "all" }
  | { kind: "tag"; tag: FilterTag }
  | { kind: "type"; type: ProductType }
  | { kind: "occasion"; occasion: Occasion };

/** All · Best sellers · New · Sale · Designer · Clone · each occasion. */
export const SHOP_CHIPS: readonly Chip[] = [
  { kind: "all" },
  { kind: "tag", tag: "bestseller" },
  { kind: "tag", tag: "new" },
  { kind: "tag", tag: "sale" },
  { kind: "type", type: "designer" },
  { kind: "type", type: "clone" },
  ...OCCASIONS.map((occasion) => ({ kind: "occasion" as const, occasion })),
];

export function chipKey(chip: Chip): string {
  switch (chip.kind) {
    case "all": return "all";
    case "tag": return `tag:${chip.tag}`;
    case "type": return `type:${chip.type}`;
    case "occasion": return `occasion:${chip.occasion}`;
  }
}

/** "All" is on when no chip-controlled filter (tag, type, occasion) is set. */
export function isChipOn(f: Filters, chip: Chip): boolean {
  switch (chip.kind) {
    case "all": return f.tag === null && f.type === null && f.occasions.length === 0;
    case "tag": return f.tag === chip.tag;
    case "type": return f.type === chip.type;
    case "occasion": return f.occasions.includes(chip.occasion);
  }
}

/**
 * Tapping a chip: tag and type chips toggle a single value, occasion chips toggle in a list,
 * "All" clears tag/type/occasions (search and the Filters-sheet values are kept).
 */
export function applyChip(f: Filters, chip: Chip): Filters {
  switch (chip.kind) {
    case "all": return { ...f, tag: null, type: null, occasions: [] };
    case "tag": return { ...f, tag: f.tag === chip.tag ? null : chip.tag };
    case "type": return { ...f, type: f.type === chip.type ? null : chip.type };
    case "occasion":
      return {
        ...f,
        occasions: f.occasions.includes(chip.occasion)
          ? f.occasions.filter((o) => o !== chip.occasion)
          : [...f.occasions, chip.occasion],
      };
  }
}

/** Active filters that live in the Filters sheet (brand, gender, price range). */
export function countSheetFilters(f: Filters): number {
  return (f.brand ? 1 : 0) + (f.gender ? 1 : 0) + (f.min !== null || f.max !== null ? 1 : 0);
}

const normalize = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "");

type Filterable = Pick<Product, "name" | "brand" | "inspiredBy" | "notes" | "occasions" | "type" | "gender" | "sizes" | "badges">;

export function applyFilters<T extends Filterable>(products: readonly T[], f: Filters): T[] {
  const terms = normalize(f.q).split(/\s+/).filter(Boolean);
  return products.filter((p) => {
    if (terms.length) {
      const hay = normalize(
        [p.name, p.brand, p.inspiredBy, ...p.notes.top, ...p.notes.heart, ...p.notes.base].join(" "),
      );
      if (!terms.every((t) => hay.includes(t))) return false;
    }
    if (f.occasions.length && !f.occasions.some((o) => p.occasions.includes(o))) return false;
    if (f.type && p.type !== f.type) return false;
    if (f.brand && p.brand !== f.brand) return false;
    if (f.gender && p.gender !== f.gender) return false;
    if (f.tag === "sale" && !isOnSale(p)) return false;
    if (f.tag && f.tag !== "sale" && !p.badges.includes(f.tag)) return false;
    if (f.min !== null || f.max !== null) {
      const price = fromPrice(p).price;
      if (f.min !== null && price < f.min) return false;
      if (f.max !== null && price > f.max) return false;
    }
    return true;
  });
}
