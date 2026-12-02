import "server-only";
import { cache } from "react";
import type { Banner } from "@/lib/types";
import { csvToRecords, parseCsv } from "./csv";
import { parseBannerRow } from "./schemas";
import { DataError, loadCsv, sheetWarn } from "./source";

/**
 * All active, valid banners in Sheet order. Date filtering happens later
 * (server at render time + again in the browser), so banners switch on the right day.
 */
export const getBanners = cache(async (): Promise<Banner[]> => {
  const { headers, records } = csvToRecords(parseCsv(await loadCsv("banners")));
  if (!headers.includes("type") || !headers.includes("active")) {
    throw new DataError("Banners tab is missing the active/type columns.");
  }
  const banners: Banner[] = [];
  for (const { rowNumber, data } of records) {
    const banner = parseBannerRow(data, (m) => sheetWarn("banners", rowNumber, m));
    if (banner) banners.push(banner);
  }
  return banners;
});
