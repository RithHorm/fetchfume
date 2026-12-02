import "server-only";
import { cache } from "react";
import { DEFAULT_SETTINGS, type Settings } from "@/lib/types";
import { csvToRecords, parseCsv } from "./csv";
import { parseNonNegative, settingRowSchema } from "./schemas";
import { DataError, loadCsv, sheetWarn } from "./source";

const KNOWN_KEYS = ["delivery_fee_phnom_penh", "free_delivery_over_phnom_penh", "delivery_fee_province_from"];

/** Delivery settings. Bad or missing values fall back to the defaults (with a server warning). */
export const getSettings = cache(async (): Promise<Settings> => {
  const { headers, records } = csvToRecords(parseCsv(await loadCsv("settings")));
  if (!headers.includes("key") || !headers.includes("value")) {
    throw new DataError("Settings tab must have key and value columns.");
  }

  const values = new Map<string, { raw: string; row: number }>();
  for (const { rowNumber, data } of records) {
    const r = settingRowSchema.safeParse(data);
    if (!r.success || !r.data.key) continue;
    if (!KNOWN_KEYS.includes(r.data.key)) {
      sheetWarn("settings", rowNumber, `unknown key "${r.data.key}", ignored`);
      continue;
    }
    if (!values.has(r.data.key)) values.set(r.data.key, { raw: r.data.value, row: rowNumber });
  }

  const number = (key: string, fallback: number): number => {
    const entry = values.get(key);
    if (!entry || entry.raw === "") return fallback;
    const n = parseNonNegative(entry.raw);
    if (n === null) {
      sheetWarn("settings", entry.row, `${key}: "${entry.raw}" is not a non-negative number, using default ${fallback}`);
      return fallback;
    }
    return n;
  };

  // free_delivery_over_phnom_penh: empty or missing = never free; 0 = free for everyone.
  let freeOver: number | null = DEFAULT_SETTINGS.freeDeliveryOverPhnomPenh;
  const freeEntry = values.get("free_delivery_over_phnom_penh");
  if (freeEntry && freeEntry.raw !== "") {
    const n = parseNonNegative(freeEntry.raw);
    if (n === null) {
      sheetWarn("settings", freeEntry.row, `free_delivery_over_phnom_penh: "${freeEntry.raw}" is invalid, free delivery disabled`);
    } else {
      freeOver = n;
    }
  }

  return {
    deliveryFeePhnomPenh: number("delivery_fee_phnom_penh", DEFAULT_SETTINGS.deliveryFeePhnomPenh),
    freeDeliveryOverPhnomPenh: freeOver,
    deliveryFeeProvinceFrom: number("delivery_fee_province_from", DEFAULT_SETTINGS.deliveryFeeProvinceFrom),
  };
});
