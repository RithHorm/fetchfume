/**
 * Shared domain types. These are the shapes the UI works with, independent of
 * where data comes from (Google Sheet today, a database later).
 */

export type Lang = "en" | "km";

export type SizeKey = "10" | "20" | "30" | "full";
export const SIZE_KEYS: readonly SizeKey[] = ["10", "20", "30", "full"];

export const STOCK_VALUES = ["in_stock", "low", "sold_out"] as const;
export type Stock = (typeof STOCK_VALUES)[number];

export const PRODUCT_TYPES = ["designer", "clone"] as const;
export type ProductType = (typeof PRODUCT_TYPES)[number];

export const GENDERS = ["men", "women", "unisex"] as const;
export type Gender = (typeof GENDERS)[number];

export const BADGES = ["bestseller", "new", "limited"] as const;
export type Badge = (typeof BADGES)[number];

export const OCCASIONS = ["school", "work", "date_night", "clubbing", "special", "versatile"] as const;
export type Occasion = (typeof OCCASIONS)[number];

export const SCENT_TYPES = [
  "fresh", "citrus", "aquatic", "aromatic", "floral", "fruity", "woody",
  "spicy", "amber", "sweet", "gourmand", "leather", "oud",
] as const;
export type ScentType = (typeof SCENT_TYPES)[number];

export const WEATHERS = ["hot", "cool", "all_year"] as const;
export type Weather = (typeof WEATHERS)[number];

export const TIMES = ["day", "night", "day_night"] as const;
export type TimeOfDay = (typeof TIMES)[number];

/** One size the product is offered in. Sizes with no price are not included at all. */
export interface SizeOption {
  size: SizeKey;
  /** Normal price in USD. */
  price: number;
  /** Valid promo price (already checked to be lower than `price`), or null. */
  salePrice: number | null;
  stock: Stock;
  /** Millilitres (10/20/30, or full_ml for the full box; null if full_ml is missing). */
  ml: number | null;
}

export interface Product {
  id: string;
  name: string;
  brand: string;
  type: ProductType | null;
  inspiredBy: string;
  gender: Gender | null;
  sizes: SizeOption[];
  badges: Badge[];
  occasions: Occasion[];
  scentTypes: ScentType[];
  notes: { top: string[]; heart: string[]; base: string[] };
  weather: Weather[];
  time: TimeOfDay | null;
  longevity: number | null;
  projection: number | null;
  description: { en: string; km: string };
  /** Safe filename inside /public/products, or null for the placeholder. */
  photo: string | null;
}

/** The small subset of a product that the cart needs on every page. */
export type CartProduct = Pick<Product, "id" | "name" | "brand" | "photo" | "sizes">;

export type BannerType = "bar" | "hero";

export interface Banner {
  type: BannerType;
  /** Inclusive YYYY-MM-DD, or null = no limit. */
  start: string | null;
  end: string | null;
  title: { en: string; km: string };
  subtitle: { en: string; km: string };
  button: { en: string; km: string };
  /** Internal link starting with "/", or null. */
  link: string | null;
  /** Safe filename inside /public/banners, or null. */
  image: string | null;
}

export interface Settings {
  deliveryFeePhnomPenh: number;
  /** null = never free; 0 = always free. */
  freeDeliveryOverPhnomPenh: number | null;
  deliveryFeeProvinceFrom: number;
}

export const DEFAULT_SETTINGS: Settings = {
  deliveryFeePhnomPenh: 1.5,
  freeDeliveryOverPhnomPenh: null,
  deliveryFeeProvinceFrom: 1.5,
};
