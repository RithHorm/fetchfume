/** Pure banner selection (runs on the server at render time and again in the browser). */
import type { Banner } from "./types";

/** Is `today` (YYYY-MM-DD) within [start, end], inclusive? Empty bounds are open-ended. */
export function isBannerLive(banner: Pick<Banner, "start" | "end">, today: string): boolean {
  if (banner.start && today < banner.start) return false;
  if (banner.end && today > banner.end) return false;
  return true;
}

/** First live row of each type (rows are already filtered to active ones, in Sheet order). */
export function pickBanners(banners: readonly Banner[], today: string): { bar: Banner | null; hero: Banner | null } {
  return {
    bar: banners.find((b) => b.type === "bar" && isBannerLive(b, today)) ?? null,
    hero: banners.find((b) => b.type === "hero" && isBannerLive(b, today)) ?? null,
  };
}
