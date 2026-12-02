/**
 * Homepage copy (hero words, ticker, numbered sections).
 * TODO(owner): PLACEHOLDER copy. Edit freely; keep the { en, km } shape.
 * TODO(owner): have a native speaker review the Khmer.
 */
import type { Label } from "@/i18n/labels";
import type { Occasion } from "@/lib/types";

/** The cycling last word of "FIND YOUR SCENT FOR ___" and the occasion it filters to. */
export const HERO_WORDS: { occasion: Occasion; label: Label }[] = [
  { occasion: "school", label: { en: "School", km: "សាលារៀន" } },
  { occasion: "work", label: { en: "Work", km: "ការងារ" } },
  { occasion: "date_night", label: { en: "Date night", km: "ការណាត់ជួប" } },
  { occasion: "clubbing", label: { en: "Clubbing", km: "ក្លឹបរាត្រី" } },
  { occasion: "special", label: { en: "Special nights", km: "រាត្រីពិសេស" } },
];

export const HERO_EYEBROW: Label = { en: "FetchFume · Phnom Penh", km: "FetchFume · ភ្នំពេញ" };

/** Fixed ticker phrases. "Decants from $X" is computed from the live prices and added automatically. */
export const TICKER_PHRASES: Label[] = [
  { en: "Authentic designer", km: "ម៉ាកដើមពិតប្រាកដ" },
  { en: "Inspired alternatives", km: "ក្លិនស្រដៀង" },
  { en: "10 · 20 · 30ml decants", km: "ដបចែក 10 · 20 · 30ml" },
  { en: "Delivery across Cambodia", km: "ដឹកជញ្ជូនទូទាំងកម្ពុជា" },
  { en: "Order on Telegram", km: "បញ្ជាទិញតាម Telegram" },
];

export const SECTION_TITLES = {
  shop: { en: "Shop", km: "ហាង" },
  howToOrder: { en: "How to order", km: "របៀបបញ្ជាទិញ" },
  designerVsClone: { en: "Designer vs clone", km: "ម៉ាកដើម ទល់នឹង ក្លិនស្រដៀង" },
  decants: { en: "How decants work", km: "ដបចែកដំណើរការយ៉ាងដូចម្ដេច" },
  telegram: { en: "Join the channel", km: "ចូលរួមឆានែល" },
  faq: { en: "Questions", km: "សំណួរ" },
} satisfies Record<string, Label>;

export const HOW_TO_ORDER: { title: Label; text: Label }[] = [
  {
    title: { en: "Pick your sizes", km: "ជ្រើសទំហំ" },
    text: {
      en: "Add 10, 20 or 30ml decants or a full box to your cart. Every price is on the card.",
      km: "ដាក់ដបចែក 10, 20 ឬ 30ml ឬដបពេញប្រអប់ចូលកន្ត្រក។ តម្លៃទាំងអស់មាននៅលើកាត។",
    },
  },
  {
    title: { en: "Send on Telegram", km: "ផ្ញើតាម Telegram" },
    text: {
      en: "Fill in your details. Our chat opens with your order already typed: just tap Send.",
      km: "បំពេញព័ត៌មានរបស់អ្នក។ ការជជែកជាមួយយើងនឹងបើកដោយមានការបញ្ជាទិញវាយរួច៖ គ្រាន់តែចុច Send។",
    },
  },
  {
    title: { en: "Pay & receive", km: "បង់ប្រាក់ និងទទួល" },
    text: {
      en: "Pay by ABA / KHQR or cash on delivery. We confirm on Telegram and deliver.",
      km: "បង់តាម ABA / KHQR ឬបង់ពេលទទួលទំនិញ។ យើងបញ្ជាក់តាម Telegram ហើយដឹកជូន។",
    },
  },
];

export const DESIGNER_VS_CLONE = {
  designer: {
    title: { en: "Designer", km: "ម៉ាកដើម" },
    points: [
      { en: "The original perfume from the brand", km: "ទឹកអប់ដើមពីម៉ាក" },
      { en: "Decanted from authentic bottles", km: "ចែកពីដបពិតប្រាកដ" },
      { en: "Best for a signature scent", km: "ល្អសម្រាប់ក្លិនប្រចាំខ្លួន" },
    ] as Label[],
  },
  clone: {
    title: { en: "Clone", km: "ក្លិនស្រដៀង" },
    points: [
      { en: "Inspired by a famous designer scent", km: "បំផុសគំនិតពីក្លិនម៉ាកល្បី" },
      { en: "Similar vibe for a fraction of the price", km: "ក្លិនស្រដៀង ក្នុងតម្លៃទាបជាង" },
      { en: "Not the original, and we always say so", km: "មិនមែនជាដើមទេ ហើយយើងតែងប្រាប់ជានិច្ច" },
    ] as Label[],
  },
};

export const DECANTS = {
  intro: {
    en: "A decant is perfume transferred from the original bottle into a smaller travel spray. Try a scent for weeks before buying a full bottle.",
    km: "ដបចែក គឺទឹកអប់ដែលចាក់ពីដបដើមចូលក្នុងដបបាញ់តូច។ សាកល្បងក្លិនរាប់សប្ដាហ៍ មុនទិញដបពេញ។",
  } as Label,
  // TODO(owner): adjust the spray estimates if needed.
  sizes: [
    { ml: 10, note: { en: "≈ 100 sprays · try it", km: "≈ 100 ដង · សាកល្បង" } },
    { ml: 20, note: { en: "≈ 200 sprays · daily use", km: "≈ 200 ដង · ប្រើប្រចាំថ្ងៃ" } },
    { ml: 30, note: { en: "≈ 300 sprays · a season", km: "≈ 300 ដង · មួយរដូវ" } },
  ] as { ml: number; note: Label }[],
};

export const TELEGRAM_BLOCK = {
  text: {
    en: "New arrivals, restocks and flash sales are posted on our Telegram channel first.",
    km: "ទំនិញថ្មី ការបំពេញស្តុក និងការបញ្ចុះតម្លៃ ត្រូវបានប្រកាសនៅលើឆានែល Telegram របស់យើងមុនគេ។",
  } as Label,
  button: { en: "Follow on Telegram", km: "តាមដាននៅលើ Telegram" } as Label,
};

export const FAQ_PREVIEW_LINK: Label = { en: "All questions", km: "សំណួរទាំងអស់" };
