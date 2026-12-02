/**
 * FAQ copy. Delivery amounts come from the Settings tab, so they stay correct automatically.
 * TODO(owner): PLACEHOLDER copy. Review every answer (and the Khmer) before launch.
 */
import type { Label } from "@/i18n/labels";
import { formatUSD } from "@/lib/format";
import type { Settings } from "@/lib/types";

export interface FaqItem {
  id: string;
  q: Label;
  a: Label;
}

export function faqItems(settings: Settings): FaqItem[] {
  const ppFee = formatUSD(settings.deliveryFeePhnomPenh);
  const free = settings.freeDeliveryOverPhnomPenh;
  const freeEn =
    free === null ? "" : free === 0 ? " Delivery in Phnom Penh is currently free." : ` Free on orders over ${formatUSD(free)}.`;
  const freeKm =
    free === null ? "" : free === 0 ? " ការដឹកក្នុងភ្នំពេញឥតគិតថ្លៃបច្ចុប្បន្ន។" : ` ឥតគិតថ្លៃ សម្រាប់ការបញ្ជាទិញលើស ${formatUSD(free)}។`;
  const provFee = formatUSD(settings.deliveryFeeProvinceFrom);

  return [
    {
      id: "how-to-order",
      q: { en: "How do I order?", km: "តើខ្ញុំបញ្ជាទិញដោយរបៀបណា?" },
      a: {
        en: "Add perfumes to your cart, go to checkout and fill in your details. Our Telegram chat opens with your order already typed: tap Send. If the message box is empty, tap and hold, then Paste (the order is copied for you). We confirm every order on Telegram.",
        km: "ដាក់ទឹកអប់ចូលកន្ត្រក ទៅកាន់ការបញ្ជាទិញ ហើយបំពេញព័ត៌មាន។ ការជជែក Telegram របស់យើងនឹងបើកដោយមានការបញ្ជាទិញវាយរួច៖ ចុច Send។ ប្រសិនបើប្រអប់សារទទេ ចុចឱ្យជាប់ រួច Paste (ការបញ្ជាទិញត្រូវបានចម្លងជូនអ្នក)។ យើងបញ្ជាក់រាល់ការបញ្ជាទិញតាម Telegram។",
      },
    },
    {
      id: "delivery",
      q: { en: "How much is delivery and how long does it take?", km: "ថ្លៃដឹកប៉ុន្មាន ហើយចំណាយពេលប៉ុន្មាន?" },
      a: {
        // TODO(owner): confirm delivery times.
        en: `Phnom Penh: ${ppFee}, usually same or next day.${freeEn} Provinces: from ${provFee} by bus or courier, usually 1 to 3 days; the exact fee is confirmed on Telegram.`,
        km: `ភ្នំពេញ៖ ${ppFee} ជាធម្មតាថ្ងៃដដែល ឬថ្ងៃបន្ទាប់។${freeKm} ខេត្ត៖ ចាប់ពី ${provFee} តាមឡានក្រុង ឬក្រុមហ៊ុនដឹកជញ្ជូន ជាធម្មតា ១ ដល់ ៣ ថ្ងៃ។ ថ្លៃពិតប្រាកដនឹងបញ្ជាក់តាម Telegram។`,
      },
    },
    {
      id: "payment",
      q: { en: "How can I pay?", km: "តើខ្ញុំអាចបង់ប្រាក់ដោយរបៀបណា?" },
      a: {
        en: "ABA / KHQR transfer (put your order number in the transfer note and send us the screenshot), or cash on delivery. No payment is taken on this website.",
        km: "ផ្ទេរប្រាក់ ABA / KHQR (ដាក់លេខការបញ្ជាទិញក្នុងកំណត់ចំណាំនៃការផ្ទេរ ហើយផ្ញើរូបថតមកយើង) ឬបង់ពេលទទួលទំនិញ។ គេហទំព័រនេះមិនកាត់ប្រាក់ទេ។",
      },
    },
    {
      id: "decants",
      q: { en: "What is a decant?", km: "តើដបចែកជាអ្វី?" },
      a: {
        en: "The same perfume, transferred from the original bottle into a 10, 20 or 30ml travel spray, so you can try a scent without buying a full bottle.",
        km: "ទឹកអប់ដូចគ្នា ដែលចាក់ពីដបដើមចូលដបបាញ់ 10, 20 ឬ 30ml ដើម្បីឱ្យអ្នកសាកល្បងក្លិនដោយមិនចាំបាច់ទិញដបពេញ។",
      },
    },
    {
      id: "clone",
      q: { en: "Are clones fake?", km: "តើក្លិនស្រដៀងជារបស់ក្លែងក្លាយឬ?" },
      a: {
        en: "No. Clones are their own perfumes from other houses, inspired by a famous designer scent. We never sell them as the original: every clone shows \"Inspired by …\".",
        km: "ទេ។ ក្លិនស្រដៀងជាទឹកអប់ផ្ទាល់ខ្លួនរបស់ម៉ាកផ្សេង ដែលបំផុសគំនិតពីក្លិនម៉ាកល្បី។ យើងមិនដែលលក់វាជាដើមទេ៖ រាល់ក្លិនស្រដៀងបង្ហាញ «ក្លិនស្រដៀង …»។",
      },
    },
    {
      id: "authentic",
      q: { en: "Are your designer perfumes authentic?", km: "តើទឹកអប់ម៉ាកដើមរបស់អ្នកពិតប្រាកដឬ?" },
      a: {
        // TODO(owner): describe where your stock comes from.
        en: "Yes. Designer decants are made from authentic bottles. Ask us on Telegram if you'd like to see the bottle.",
        km: "បាទ/ចាស។ ដបចែកម៉ាកដើមធ្វើពីដបពិតប្រាកដ។ សួរយើងតាម Telegram ប្រសិនបើអ្នកចង់ឃើញដប។",
      },
    },
  ];
}
