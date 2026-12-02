/**
 * English + Khmer labels for every fixed value used in the Sheet.
 * Sheet values stay in English; only these display labels are translated.
 * TODO(owner): review the Khmer labels.
 */
import type {
  Badge, Gender, Occasion, ProductType, ScentType, Stock, TimeOfDay, Weather,
} from "@/lib/types";

export interface Label {
  en: string;
  km: string;
}

export const BADGE_LABELS: Record<Badge, Label> = {
  bestseller: { en: "Bestseller", km: "លក់ដាច់បំផុត" },
  new: { en: "New", km: "ថ្មី" },
  limited: { en: "Limited", km: "មានចំនួនកំណត់" },
};

export const OCCASION_LABELS: Record<Occasion, Label> = {
  school: { en: "School", km: "សាលារៀន" },
  work: { en: "Work", km: "ការងារ" },
  date_night: { en: "Date night", km: "ណាត់ជួប" },
  clubbing: { en: "Clubbing", km: "ក្លឹបកម្សាន្ត" },
  special: { en: "Special occasion", km: "ឱកាសពិសេស" },
  versatile: { en: "Versatile", km: "គ្រប់ឱកាស" },
};

export const SCENT_LABELS: Record<ScentType, Label> = {
  fresh: { en: "Fresh", km: "ស្រស់ស្រាយ" },
  citrus: { en: "Citrus", km: "ក្រូចឆ្មា" },
  aquatic: { en: "Aquatic", km: "ក្លិនសមុទ្រ" },
  aromatic: { en: "Aromatic", km: "ឱសថក្រអូប" },
  floral: { en: "Floral", km: "ផ្កា" },
  fruity: { en: "Fruity", km: "ផ្លែឈើ" },
  woody: { en: "Woody", km: "ឈើ" },
  spicy: { en: "Spicy", km: "គ្រឿងទេស" },
  amber: { en: "Amber", km: "អំប៊ែរ" },
  sweet: { en: "Sweet", km: "ផ្អែម" },
  gourmand: { en: "Gourmand", km: "បង្អែម" },
  leather: { en: "Leather", km: "ស្បែក" },
  oud: { en: "Oud", km: "ខ្លឹមចន្ទន៍ (អូដ)" },
};

export const WEATHER_LABELS: Record<Weather, Label> = {
  hot: { en: "Hot weather", km: "អាកាសធាតុក្ដៅ" },
  cool: { en: "Cool weather", km: "អាកាសធាតុត្រជាក់" },
  all_year: { en: "All year", km: "ពេញមួយឆ្នាំ" },
};

export const TIME_LABELS: Record<TimeOfDay, Label> = {
  day: { en: "Day", km: "ពេលថ្ងៃ" },
  night: { en: "Night", km: "ពេលយប់" },
  day_night: { en: "Day & night", km: "ថ្ងៃ និងយប់" },
};

export const GENDER_LABELS: Record<Gender, Label> = {
  men: { en: "Men", km: "បុរស" },
  women: { en: "Women", km: "នារី" },
  unisex: { en: "Unisex", km: "បុរស និងនារី" },
};

export const TYPE_LABELS: Record<ProductType, Label> = {
  designer: { en: "Designer", km: "ម៉ាកដើម" },
  clone: { en: "Inspired (clone)", km: "ក្លិនស្រដៀង" },
};

export const STOCK_LABELS: Record<Stock, Label> = {
  in_stock: { en: "In stock", km: "មានក្នុងស្តុក" },
  low: { en: "Low stock", km: "ស្តុកនៅតិច" },
  sold_out: { en: "Sold out", km: "អស់ពីស្តុក" },
};
