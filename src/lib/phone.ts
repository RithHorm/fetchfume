/**
 * Lenient Cambodian phone validation.
 * Accepts 0XX XXX XXX(X) or +855 XX XXX XXX(X); spaces, dashes, dots and brackets allowed.
 * Returns the normalized local form ("012 345 678") or null if invalid.
 */
export function normalizeCambodianPhone(input: string): string | null {
  let digits = input.trim().replace(/[\s\-.()]/g, "");
  let international = true;
  if (digits.startsWith("+855")) digits = digits.slice(4);
  else if (digits.startsWith("00855")) digits = digits.slice(5);
  else if (digits.startsWith("855") && digits.length >= 11) digits = digits.slice(3);
  else international = false;
  // After +855 people often keep the leading 0 ("+855 012 ..."); accept both forms.
  if (international && !digits.startsWith("0")) digits = "0" + digits;

  if (!/^0[1-9]\d{7,8}$/.test(digits)) return null;
  // 012 345 678 or 012 345 6789
  return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
}
