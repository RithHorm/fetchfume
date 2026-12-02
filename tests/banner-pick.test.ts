import { describe, expect, it } from "vitest";
import { isBannerLive, pickBanners } from "@/lib/banner-pick";
import type { Banner } from "@/lib/types";

const banner = (type: Banner["type"], start: string | null, end: string | null, title: string = type): Banner => ({
  type, start, end, title: { en: title, km: "" }, subtitle: { en: "", km: "" }, button: { en: "", km: "" }, link: null, image: null,
});

describe("isBannerLive", () => {
  it("is inclusive of start and end dates", () => {
    const b = banner("hero", "2026-11-20", "2026-12-31");
    expect(isBannerLive(b, "2026-11-19")).toBe(false);
    expect(isBannerLive(b, "2026-11-20")).toBe(true);
    expect(isBannerLive(b, "2026-12-31")).toBe(true);
    expect(isBannerLive(b, "2027-01-01")).toBe(false);
  });

  it("treats empty bounds as open-ended", () => {
    expect(isBannerLive(banner("bar", null, null), "2030-01-01")).toBe(true);
    expect(isBannerLive(banner("bar", "2026-12-01", null), "2026-11-30")).toBe(false);
    expect(isBannerLive(banner("bar", null, "2026-12-01"), "2026-12-02")).toBe(false);
  });
});

describe("pickBanners", () => {
  const sale = banner("hero", "2026-11-20", "2026-12-31", "Year-end sale");
  const bar = banner("bar", "2026-01-01", "2027-12-31", "Free delivery");

  it("shows the announcement bar only when one is live", () => {
    expect(pickBanners([bar], "2026-12-02").bar?.title.en).toBe("Free delivery");
    expect(pickBanners([bar], "2028-01-01").bar).toBeNull();
    expect(pickBanners([], "2026-12-02").bar).toBeNull();
  });

  it("a live promo hero replaces the default hero; after it ends the default returns (null)", () => {
    expect(pickBanners([sale, bar], "2026-12-02").hero?.title.en).toBe("Year-end sale");
    expect(pickBanners([sale, bar], "2027-01-01").hero).toBeNull();
    expect(pickBanners([sale, bar], "2026-11-01").hero).toBeNull();
  });

  it("the first live row of each type wins (Sheet order)", () => {
    const later = banner("hero", "2026-01-01", "2027-12-31", "Always");
    expect(pickBanners([sale, later], "2026-12-02").hero?.title.en).toBe("Year-end sale");
    expect(pickBanners([sale, later], "2027-02-01").hero?.title.en).toBe("Always");
    expect(pickBanners([bar, banner("bar", null, null, "Second")], "2026-12-02").bar?.title.en).toBe("Free delivery");
  });

  it("never mixes types", () => {
    expect(pickBanners([bar], "2026-12-02").hero).toBeNull();
    expect(pickBanners([sale], "2026-12-02").bar).toBeNull();
  });
});
