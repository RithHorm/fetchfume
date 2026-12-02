/**
 * About page copy.
 * TODO(owner): PLACEHOLDER copy. Replace with your own story (and have the Khmer reviewed).
 */
import type { Label } from "@/i18n/labels";

export const ABOUT = {
  title: { en: "About FetchFume", km: "អំពី FetchFume" } as Label,
  lead: {
    en: "Perfume shouldn't be a blind buy. We decant designer fragrances and carefully chosen inspired alternatives so you can find your scent first.",
    km: "ទឹកអប់មិនគួរជាការទិញដោយងងឹតងងុលទេ។ យើងចែកទឹកអប់ម៉ាកដើម និងក្លិនស្រដៀងដែលបានជ្រើសរើសយ៉ាងប្រុងប្រយ័ត្ន ដើម្បីឱ្យអ្នករកឃើញក្លិនរបស់អ្នកជាមុន។",
  } as Label,
  blocks: [
    {
      title: { en: "Who we are", km: "យើងជានរណា" },
      text: {
        en: "A small perfume shop from Phnom Penh, run by people who own too many bottles. (TODO: your story.)",
        km: "ហាងទឹកអប់តូចមួយនៅភ្នំពេញ ដំណើរការដោយមនុស្សដែលមានដបទឹកអប់ច្រើនពេក។ (TODO៖ រឿងរបស់អ្នក។)",
      },
    },
    {
      title: { en: "What we promise", km: "អ្វីដែលយើងសន្យា" },
      text: {
        en: "Clear prices for every size, honest labels (designer is designer, clones always say \"Inspired by\"), and a real person confirming every order on Telegram.",
        km: "តម្លៃច្បាស់លាស់សម្រាប់គ្រប់ទំហំ ស្លាកស្មោះត្រង់ (ម៉ាកដើមគឺម៉ាកដើម ក្លិនស្រដៀងតែងសរសេរ «ក្លិនស្រដៀង») និងមនុស្សពិតបញ្ជាក់រាល់ការបញ្ជាទិញតាម Telegram។",
      },
    },
    {
      title: { en: "Where we deliver", km: "កន្លែងដែលយើងដឹកជូន" },
      text: {
        en: "Across Phnom Penh and to every province in Cambodia.",
        km: "ទូទាំងភ្នំពេញ និងគ្រប់ខេត្តនៅកម្ពុជា។",
      },
    },
  ] as { title: Label; text: Label }[],
};
