import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";

/** ISR window: data and pages refresh at most every 5 minutes. */
export const REVALIDATE_SECONDS = 300;

export type SheetTab = "products" | "banners" | "settings";

const ENV_NAMES: Record<SheetTab, string> = {
  products: "PRODUCTS_CSV_URL",
  banners: "BANNERS_CSV_URL",
  settings: "SETTINGS_CSV_URL",
};

const MAX_CSV_CHARS = 2_000_000;
const FETCH_TIMEOUT_MS = 15_000;

/** Thrown when data can't be loaded. Pages let it bubble up so ISR keeps the last good version. */
export class DataError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DataError";
  }
}

export function isSampleMode(): boolean {
  return process.env.USE_SAMPLE_DATA === "true";
}

/**
 * Returns the raw CSV text of one Sheet tab.
 * Throws (never returns empty/broken data) so a failed refresh never replaces good pages.
 * Error messages deliberately never include the CSV URL.
 */
export async function loadCsv(tab: SheetTab): Promise<string> {
  if (isSampleMode()) {
    return readFile(path.join(process.cwd(), "sample-data", `${tab}.csv`), "utf8");
  }

  const envName = ENV_NAMES[tab];
  const raw = process.env[envName];
  if (!raw) throw new DataError(`${envName} is not set (or set USE_SAMPLE_DATA=true).`);

  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new DataError(`${envName} is not a valid URL.`);
  }
  if (url.protocol !== "https:") throw new DataError(`${envName} must use https.`);

  let res: Response;
  try {
    res = await fetch(url, {
      next: { revalidate: REVALIDATE_SECONDS, tags: [`sheet-${tab}`] },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: { accept: "text/csv,text/plain;q=0.9" },
    });
  } catch (err) {
    throw new DataError(`Could not reach the ${tab} sheet (${(err as Error).name}).`);
  }
  if (!res.ok) throw new DataError(`The ${tab} sheet returned HTTP ${res.status}.`);

  const text = await res.text();
  if (text.length > MAX_CSV_CHARS) throw new DataError(`The ${tab} sheet is unexpectedly large.`);
  if (/^\s*<(!doctype|html)/i.test(text)) {
    throw new DataError(`The ${tab} sheet returned a web page instead of CSV. Is the tab published as CSV?`);
  }
  return text;
}

const warned = new Set<string>();

/** Server-side warning for Sheet problems (shows in Vercel logs, never to visitors). Logged once per server instance. */
export function sheetWarn(tab: SheetTab, rowNumber: number | null, message: string): void {
  const line = `[sheet:${tab}]${rowNumber ? ` row ${rowNumber}:` : ""} ${message}`;
  if (warned.has(line)) return;
  if (warned.size > 500) warned.clear();
  warned.add(line);
  console.warn(line);
}
