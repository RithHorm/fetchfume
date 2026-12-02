/** Pure formatting helpers (shared by server and client). */

/** $12 or $12.50. Uses integer cents to avoid floating-point surprises. */
export function formatUSD(amount: number): string {
  const cents = Math.round(amount * 100);
  const whole = Math.floor(Math.abs(cents) / 100);
  const rest = Math.abs(cents) % 100;
  const sign = cents < 0 ? "-" : "";
  return rest === 0 ? `${sign}$${whole}` : `${sign}$${whole}.${String(rest).padStart(2, "0")}`;
}

/** Always two decimals, for the order message: $12.00 */
export function formatUSDExact(amount: number): string {
  const cents = Math.round(amount * 100);
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(cents);
  return `${sign}$${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, "0")}`;
}

/** Cambodia has no daylight saving: always UTC+7. */
const PHNOM_PENH_OFFSET_MS = 7 * 60 * 60 * 1000;

/** Today's date in Phnom Penh as YYYY-MM-DD. */
export function phnomPenhDate(now: Date = new Date()): string {
  return new Date(now.getTime() + PHNOM_PENH_OFFSET_MS).toISOString().slice(0, 10);
}

/** "YYYY-MM-DD HH:MM" in Phnom Penh time. */
export function phnomPenhDateTime(now: Date = new Date()): string {
  const iso = new Date(now.getTime() + PHNOM_PENH_OFFSET_MS).toISOString();
  return `${iso.slice(0, 10)} ${iso.slice(11, 16)}`;
}
