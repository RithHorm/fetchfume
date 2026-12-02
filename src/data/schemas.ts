import "server-only";
import { z } from "zod";
import { safeImageFilename, safeInternalLink } from "@/lib/safe";
import {
  BADGES, GENDERS, OCCASIONS, PRODUCT_TYPES, SCENT_TYPES, STOCK_VALUES, TIMES, WEATHERS,
  type Banner, type Product, type SizeKey, type SizeOption, type Stock,
} from "@/lib/types";

/** Collects non-fatal problems so they can be logged as server warnings. */
export type Warn = (message: string) => void;

// ---------- primitives ----------

/** Every cell is untrusted text: trimmed, invisible control characters removed, length-capped. */
const cell = (max: number) =>
  z
    .string()
    .optional()
    .default("")
    // eslint-disable-next-line no-control-regex
    .transform((s) => s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim().slice(0, max));

export const productIdSchema = z
  .string()
  .max(80)
  .regex(/^[a-z0-9]+(?:[-_][a-z0-9]+)*$/, "id must be a lowercase slug (letters, numbers, dashes)");

const priceSchema = z.coerce.number().positive().max(10_000);
const levelSchema = z.coerce.number().int().min(1).max(5);
const mlSchema = z.coerce.number().int().positive().max(1000);
const nonNegativeSchema = z.coerce.number().min(0).max(10_000);

const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((s) => {
    const d = new Date(`${s}T00:00:00Z`);
    return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(s);
  }, "not a real date");

const isTrue = (v: string) => v.trim().toUpperCase() === "TRUE";

function parsePrice(raw: string, field: string, warn: Warn): number | null {
  const cleaned = raw.replace(/[$\s,]/g, "");
  if (!cleaned) return null;
  const r = priceSchema.safeParse(cleaned);
  if (!r.success) {
    warn(`${field}: "${raw}" is not a valid price, ignored`);
    return null;
  }
  return Math.round(r.data * 100) / 100;
}

function parseOptional<T>(schema: z.ZodType<T>, raw: string, field: string, warn: Warn): T | null {
  if (!raw) return null;
  const r = schema.safeParse(raw);
  if (!r.success) {
    warn(`${field}: "${raw}" is invalid, ignored`);
    return null;
  }
  return r.data;
}

function parseEnum<T extends string>(allowed: readonly T[], raw: string, field: string, warn: Warn): T | null {
  // Forgiving about case, spaces and dashes: "Sold Out", "sold-out" and "sold_out" all match.
  const v = raw.trim().toLowerCase().replace(/[\s-]+/g, "_");
  if (!v) return null;
  if ((allowed as readonly string[]).includes(v)) return v as T;
  warn(`${field}: unknown value "${raw}", skipped`);
  return null;
}

function parseEnumList<T extends string>(allowed: readonly T[], raw: string, field: string, warn: Warn): T[] {
  const out: T[] = [];
  for (const part of splitList(raw)) {
    const v = parseEnum(allowed, part, field, warn);
    if (v && !out.includes(v)) out.push(v);
  }
  return out;
}

function splitList(raw: string): string[] {
  return raw.split("|").map((s) => s.trim()).filter(Boolean);
}

function parseNotes(raw: string): string[] {
  return splitList(raw).map((n) => n.slice(0, 40)).slice(0, 15);
}

// ---------- products ----------

export const PRODUCT_COLUMNS = [
  "id", "active", "sort_order", "name", "brand", "type", "inspired_by", "gender",
  "price_10", "price_20", "price_30", "price_full", "full_ml",
  "sale_10", "sale_20", "sale_30", "sale_full", "stock_decant", "stock_full",
  "badges", "occasions", "scent_type", "notes_top", "notes_heart", "notes_base",
  "weather", "time", "longevity", "projection", "description_en", "description_km", "photo",
] as const;

const productRowSchema = z.object({
  id: cell(80).transform((s) => s.toLowerCase()),
  active: cell(10),
  sort_order: cell(10),
  name: cell(120),
  brand: cell(80),
  type: cell(20),
  inspired_by: cell(120),
  gender: cell(20),
  price_10: cell(20), price_20: cell(20), price_30: cell(20), price_full: cell(20),
  full_ml: cell(10),
  sale_10: cell(20), sale_20: cell(20), sale_30: cell(20), sale_full: cell(20),
  stock_decant: cell(20),
  stock_full: cell(20),
  badges: cell(200),
  occasions: cell(300),
  scent_type: cell(300),
  notes_top: cell(600), notes_heart: cell(600), notes_base: cell(600),
  weather: cell(100),
  time: cell(20),
  longevity: cell(5),
  projection: cell(5),
  description_en: cell(2000),
  description_km: cell(2000),
  photo: cell(120),
});

export interface ParsedProduct {
  product: Product;
  active: boolean;
  sortOrder: number | null;
}

function parseStock(raw: string, field: string, warn: Warn): Stock {
  // Empty means in stock. Unknown values are reported and treated as in stock.
  return parseEnum(STOCK_VALUES, raw, field, warn) ?? "in_stock";
}

/**
 * Validates one Products row. Returns null (row skipped) if the id or name is missing/invalid
 * or no size has a valid price. Unknown tag values are dropped with a warning.
 */
export function parseProductRow(record: Record<string, string>, warn: Warn): ParsedProduct | null {
  const parsed = productRowSchema.safeParse(record);
  if (!parsed.success) {
    warn("row could not be read, skipped");
    return null;
  }
  const r = parsed.data;

  const id = productIdSchema.safeParse(r.id);
  if (!id.success) {
    warn(`invalid or missing id "${r.id}", row skipped`);
    return null;
  }
  if (!r.name) {
    warn(`"${r.id}" has no name, row skipped`);
    return null;
  }

  const stockDecant = parseStock(r.stock_decant, "stock_decant", warn);
  const stockFull = parseStock(r.stock_full, "stock_full", warn);
  const fullMl = parseOptional(mlSchema, r.full_ml, "full_ml", warn);

  const sizeDefs: { size: SizeKey; price: string; sale: string; ml: number | null; stock: Stock }[] = [
    { size: "10", price: r.price_10, sale: r.sale_10, ml: 10, stock: stockDecant },
    { size: "20", price: r.price_20, sale: r.sale_20, ml: 20, stock: stockDecant },
    { size: "30", price: r.price_30, sale: r.sale_30, ml: 30, stock: stockDecant },
    { size: "full", price: r.price_full, sale: r.sale_full, ml: fullMl, stock: stockFull },
  ];

  const sizes: SizeOption[] = [];
  for (const def of sizeDefs) {
    const price = parsePrice(def.price, `price_${def.size}`, warn);
    if (price === null) {
      if (def.sale) warn(`sale_${def.size} is set but price_${def.size} is empty, sale ignored`);
      continue;
    }
    let salePrice = parsePrice(def.sale, `sale_${def.size}`, warn);
    if (salePrice !== null && salePrice >= price) {
      warn(`sale_${def.size} (${salePrice}) is not lower than price_${def.size} (${price}), sale ignored`);
      salePrice = null;
    }
    sizes.push({ size: def.size, price, salePrice, stock: def.stock, ml: def.ml });
  }

  if (sizes.length === 0) {
    warn(`"${id.data}" has no valid price, row skipped`);
    return null;
  }

  const photo = safeImageFilename(r.photo);
  if (r.photo && !photo) warn(`photo "${r.photo}" is not a safe image filename, placeholder used`);

  const sortOrder = parseOptional(z.coerce.number(), r.sort_order, "sort_order", warn);

  return {
    active: isTrue(r.active),
    sortOrder,
    product: {
      id: id.data,
      name: r.name,
      brand: r.brand,
      type: parseEnum(PRODUCT_TYPES, r.type, "type", warn),
      inspiredBy: r.inspired_by,
      gender: parseEnum(GENDERS, r.gender, "gender", warn),
      sizes,
      badges: parseEnumList(BADGES, r.badges, "badges", warn),
      occasions: parseEnumList(OCCASIONS, r.occasions, "occasions", warn),
      scentTypes: parseEnumList(SCENT_TYPES, r.scent_type, "scent_type", warn),
      notes: { top: parseNotes(r.notes_top), heart: parseNotes(r.notes_heart), base: parseNotes(r.notes_base) },
      weather: parseEnumList(WEATHERS, r.weather, "weather", warn),
      time: parseEnum(TIMES, r.time, "time", warn),
      longevity: parseOptional(levelSchema, r.longevity, "longevity", warn),
      projection: parseOptional(levelSchema, r.projection, "projection", warn),
      description: { en: r.description_en, km: r.description_km },
      photo,
    },
  };
}

// ---------- banners ----------

const bannerRowSchema = z.object({
  active: cell(10),
  type: cell(10),
  start: cell(20),
  end: cell(20),
  title_en: cell(120), title_km: cell(120),
  subtitle_en: cell(240), subtitle_km: cell(240),
  button_en: cell(40), button_km: cell(40),
  link: cell(300),
  image: cell(120),
});

/** Returns an active, valid banner, or null (inactive rows are skipped silently). */
export function parseBannerRow(record: Record<string, string>, warn: Warn): Banner | null {
  const parsed = bannerRowSchema.safeParse(record);
  if (!parsed.success) {
    warn("row could not be read, skipped");
    return null;
  }
  const r = parsed.data;
  if (!isTrue(r.active)) return null;

  const type = parseEnum(["bar", "hero"] as const, r.type, "type", warn);
  if (!type) return null;

  const start = r.start ? dateSchema.safeParse(r.start) : null;
  const end = r.end ? dateSchema.safeParse(r.end) : null;
  if ((start && !start.success) || (end && !end.success)) {
    warn(`start/end must be YYYY-MM-DD, banner skipped`);
    return null;
  }
  if (!r.title_en && !r.title_km) {
    warn(`banner has no title, skipped`);
    return null;
  }

  const link = safeInternalLink(r.link);
  if (r.link && !link) warn(`link "${r.link}" is not an internal link starting with "/", ignored`);
  const image = safeImageFilename(r.image);
  if (r.image && !image) warn(`image "${r.image}" is not a safe image filename, ignored`);

  return {
    type,
    start: start?.success ? start.data : null,
    end: end?.success ? end.data : null,
    title: { en: r.title_en, km: r.title_km },
    subtitle: { en: r.subtitle_en, km: r.subtitle_km },
    button: { en: r.button_en, km: r.button_km },
    link,
    image,
  };
}

// ---------- settings ----------

export const settingRowSchema = z.object({
  key: cell(60).transform((s) => s.toLowerCase()),
  value: cell(60),
});

export function parseNonNegative(raw: string): number | null {
  const r = nonNegativeSchema.safeParse(raw.replace(/[$\s,]/g, ""));
  return r.success ? Math.round(r.data * 100) / 100 : null;
}
