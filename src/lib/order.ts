/**
 * Order number, plain-text order message (always English, for the shop owner) and the
 * prefilled Telegram chat link. Pure apart from the random source, which is injectable for tests.
 */
import { formatUSDExact, phnomPenhDate } from "./format";
import type { PricedCart } from "./pricing";
import { cleanLine, cleanMultiline } from "./safe";

export const TELEGRAM_MESSAGE_LIMIT = 4096;

/** Longest prefilled link we generate; above this, the text param is skipped (copy + paste instead). */
export const TELEGRAM_URL_MAX = 2000;

const TELEGRAM_USERNAME_RE = /^[A-Za-z0-9_]{5,32}$/;

/**
 * Link that opens OUR chat with the order pre-typed: https://t.me/{username}?text={encoded}.
 * The customer still has to tap Send (human confirmation). Never uses t.me/share/url.
 * If the encoded link would exceed `max` characters (or the text can't be encoded), returns the
 * plain chat link and `prefilled: false`; the message is then pasted from the clipboard.
 */
export function buildTelegramOrderUrl(
  username: string,
  message: string,
  max: number = TELEGRAM_URL_MAX,
): { url: string; prefilled: boolean } {
  if (!TELEGRAM_USERNAME_RE.test(username)) throw new Error("Invalid Telegram username");
  const chat = `https://t.me/${username}`;
  let withText: string;
  try {
    withText = `${chat}?text=${encodeURIComponent(message)}`;
  } catch {
    // encodeURIComponent throws on lone surrogates; fall back to copy + paste.
    return { url: chat, prefilled: false };
  }
  return withText.length <= max ? { url: withText, prefilled: true } : { url: chat, prefilled: false };
}

export const FIELD_LIMITS = {
  name: 60,
  phone: 20,
  address: 300,
} as const;

export type PaymentMethod = "aba" | "cod";

export interface CustomerDetails {
  name: string;
  phone: string;
  area: "phnom_penh" | "province";
  /** English province name when area = province. */
  provinceName?: string;
  address: string;
  payment: PaymentMethod;
}

// No 0/O/1/I to avoid confusion when the customer types the order number.
const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

type RandomFill = (bytes: Uint8Array) => Uint8Array;
const defaultRandom: RandomFill = (bytes) => globalThis.crypto.getRandomValues(bytes);

/** FF-YYMMDD-XXXX (Phnom Penh date, XXXX from crypto.getRandomValues). */
export function generateOrderNumber(now: Date = new Date(), random: RandomFill = defaultRandom): string {
  const ymd = phnomPenhDate(now).replace(/-/g, "").slice(2);
  let suffix = "";
  // The alphabet has 32 symbols and 256 is a multiple of 32, so `byte % 32` is unbiased.
  const bytes = random(new Uint8Array(4));
  for (const b of bytes) suffix += ALPHABET[b % ALPHABET.length];
  return `FF-${ymd}-${suffix}`;
}

const PAYMENT_LABEL: Record<PaymentMethod, string> = {
  aba: "ABA / KHQR transfer",
  cod: "Cash on delivery",
};

const sizeLabel = (size: string, ml: number | null) =>
  size === "full" ? `Full box${ml ? ` ${ml}ml` : ""}` : `${size}ml`;

function truncate(text: string, max: number): string {
  return text.length <= max ? text : text.slice(0, max - 1) + "…";
}

export interface OrderMessageInput {
  orderNumber: string;
  cart: PricedCart;
  customer: CustomerDetails;
}

/**
 * Short, plain-English order message (it is pre-typed into our Telegram chat, so it must stay
 * well under the ~2000-character link budget for normal carts). Built ONLY from validated,
 * priced cart lines and sanitized customer fields.
 */
export function buildOrderMessage({ orderNumber, cart, customer }: OrderMessageInput): string {
  const name = cleanLine(customer.name, FIELD_LIMITS.name);
  const phone = cleanLine(customer.phone, FIELD_LIMITS.phone);
  const province = cleanLine(customer.provinceName ?? "", 40);

  const head: string[] = [`ORDER ${orderNumber}`, ""];

  const items: string[] = cart.lines.map((l, i) => {
    const title = `${i + 1}. ${truncate(cleanLine(l.name, 80), 60)}`;
    const sale = l.onSale ? ` (sale, was ${formatUSDExact(l.regularPrice)})` : "";
    return `${title}\n   ${sizeLabel(l.size, l.ml)} x${l.qty} @ ${formatUSDExact(l.unitPrice)}${sale} = ${formatUSDExact(l.lineTotal)}`;
  });

  const totals: string[] = ["", `Subtotal: ${formatUSDExact(cart.subtotal)}`];
  if (cart.delivery.kind === "phnom_penh") {
    totals.push(`Delivery: ${cart.delivery.free ? "FREE" : formatUSDExact(cart.delivery.fee)}`);
    totals.push(`TOTAL: ${formatUSDExact(cart.total)}`);
  } else {
    totals.push(`Delivery: TBC (from ${formatUSDExact(cart.delivery.fromFee)})`);
    totals.push(`TOTAL (excl. delivery): ${formatUSDExact(cart.total)}`);
  }
  totals.push(`Payment: ${PAYMENT_LABEL[customer.payment]}`);

  const customerBlock = (address: string) => [
    "",
    `Name: ${name}`,
    `Phone: ${phone}`,
    customer.area === "phnom_penh" ? "Area: Phnom Penh" : `Area: Province - ${province || "(not given)"}`,
    `Address: ${address || "(none)"}`,
  ];

  const assemble = (address: string, itemLines: string[]) =>
    [...head, ...itemLines, ...totals, ...customerBlock(address)].join("\n");

  let address = cleanMultiline(customer.address, FIELD_LIMITS.address);
  let message = assemble(address, items);

  // Safety net: with the field and cart limits this should never trigger,
  // but the message must never exceed Telegram's limit.
  if (message.length > TELEGRAM_MESSAGE_LIMIT) {
    address = truncate(address, 120);
    message = assemble(address, items);
  }
  if (message.length > TELEGRAM_MESSAGE_LIMIT) {
    const marker = "\n…(message shortened)";
    message = message.slice(0, TELEGRAM_MESSAGE_LIMIT - marker.length) + marker;
  }
  return message;
}
