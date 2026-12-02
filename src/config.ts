/**
 * Shop configuration that must NOT come from the Google Sheet.
 * Order and payment destinations live here, in code, so that editing the Sheet
 * can never redirect customers' orders or payments somewhere else.
 *
 * This file is imported by client code too, so never put secrets here.
 */
import type { Lang } from "@/lib/types";

/** Telegram username that receives orders (without "@"). */
export const TELEGRAM_USERNAME = "fetchfume_only";

/** Public Telegram channel linked in the footer. */
export const TELEGRAM_CHANNEL_URL = "https://t.me/FetchFume";

/** Direct chat link built from the username above. */
export const TELEGRAM_CHAT_URL = `https://t.me/${TELEGRAM_USERNAME}`;

/** Language shown to first-time visitors (before they use the toggle). */
// TODO(owner): your answer listed "English / Khmer". English is the current default; change to "km" if you prefer.
export const DEFAULT_LANG: Lang = "en";

/**
 * ABA / KHQR payment details shown on the order confirmation screen
 * when the customer chooses "ABA / KHQR transfer".
 */
export const PAYMENT = {
  // TODO(owner): PLACEHOLDER. Replace with your real ABA account name / number.
  abaNote: {
    en: "PLACEHOLDER: ABA account name and number go here.",
    km: "PLACEHOLDER: ឈ្មោះ និងលេខគណនី ABA នៅទីនេះ។",
  },
  // TODO(owner): PLACEHOLDER image. Replace /public/payment/khqr.png with your real KHQR code.
  khqrImage: "/payment/khqr.png",
} as const;

/**
 * Public site URL, used for absolute links in Telegram/Open Graph previews.
 * Leave CUSTOM_DOMAIN empty to use the Vercel production URL automatically.
 */
// TODO(owner): set to e.g. "https://fetchfume.com" when you add a custom domain.
const CUSTOM_DOMAIN: string = "";

export function getSiteUrl(): string {
  if (CUSTOM_DOMAIN) return CUSTOM_DOMAIN.replace(/\/+$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL; // set automatically by Vercel
  if (vercel) return `https://${vercel}`;
  return "http://localhost:3000";
}

export const SHOP_NAME = "FetchFume";
