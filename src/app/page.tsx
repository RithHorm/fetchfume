import { Suspense } from "react";
import { getBanners, getProducts, getSettings } from "@/data";
import { HERO_WORDS, SECTION_TITLES, TICKER_PHRASES } from "@/content/home";
import { formatUSD, phnomPenhDate } from "@/lib/format";
import { compactSizeLabel, effectivePrice, isAllSoldOut, isAvailable } from "@/lib/product";
import type { Product } from "@/lib/types";
import { Catalog, CatalogStatic } from "@/components/client/Catalog";
import { Hero, type RailItem } from "@/components/home/Hero";
import { DesignerVsClone, FaqPreview, HowDecantsWork, HowToOrder, TelegramChannel } from "@/components/home/Sections";
import type { CardProduct } from "@/components/ProductCard";
import { SectionHeader } from "@/components/SectionHeader";
import { L, T } from "@/components/T";
import { Ticker } from "@/components/Ticker";

export const revalidate = 300;

/** Best sellers first, topped up with other available products (cheapest available size shown). */
function railItems(products: Product[], max = 8): RailItem[] {
  const available = products.filter((p) => !isAllSoldOut(p));
  const best = available.filter((p) => p.badges.includes("bestseller"));
  const rest = available.filter((p) => !p.badges.includes("bestseller"));
  const picked = [...best, ...rest.slice(0, Math.max(0, 4 - best.length))].slice(0, max);
  return picked.map((p) => {
    const sizes = p.sizes.filter(isAvailable);
    const cheapest = sizes.reduce((a, b) => (effectivePrice(b) < effectivePrice(a) ? b : a));
    return {
      id: p.id, name: p.name, brand: p.brand, photo: p.photo,
      price: effectivePrice(cheapest), label: compactSizeLabel(cheapest.size, cheapest.ml),
    };
  });
}

/** Unique notes (top + heart first) for the hero / ticker backdrop. */
function scentNotes(products: Product[], max = 14): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const p of products) {
    for (const n of [...p.notes.top, ...p.notes.heart, ...p.notes.base]) {
      const key = n.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(n);
      if (out.length >= max) return out;
    }
  }
  return out;
}

/** Lowest available 10ml price, for "DECANTS FROM $X". */
function decantsFrom(products: Product[]): number | null {
  let min: number | null = null;
  for (const p of products) {
    for (const s of p.sizes) {
      if (s.size !== "10" || !isAvailable(s)) continue;
      const price = effectivePrice(s);
      if (min === null || price < min) min = price;
    }
  }
  return min;
}

export default async function HomePage() {
  const [products, banners, settings] = await Promise.all([getProducts(), getBanners(), getSettings()]);
  const heroes = banners.filter((b) => b.type === "hero");
  // The grid only needs card + search fields; descriptions stay on the product page.
  const cards: CardProduct[] = products.map(({ description: _description, ...rest }) => rest);
  const notes = scentNotes(products);
  const from = decantsFrom(products);

  const tickerItems = [
    ...(from !== null ? [<T key="from" k="decantsFrom" vars={{ price: formatUSD(from) }} />] : []),
    ...TICKER_PHRASES.map((p, i) => <L key={i} label={p} />),
  ];
  const occasionTicker = HERO_WORDS.map((w) => <L key={w.occasion} label={w.label} />);
  const tickerClass = "border-b-[3px] border-black bg-black py-1 text-white";
  const tickerItemClass = "text-sm font-extrabold uppercase";

  return (
    <>
      <Hero banners={heroes} serverToday={phnomPenhDate()} rail={railItems(products)} notes={notes} />

      <Ticker items={tickerItems} className={tickerClass} itemClassName={tickerItemClass} duration={35} />

      <section id="shop" aria-labelledby="shop-title">
        {/* Old links to /#catalog still land here. */}
        <span id="catalog" aria-hidden className="block" />
        <SectionHeader number={1} title={SECTION_TITLES.shop} id="shop-title" />
        {/* The pre-rendered HTML shows the full grid; filters from the URL apply after load. */}
        <Suspense fallback={<CatalogStatic products={cards} />}>
          <Catalog products={cards} />
        </Suspense>
      </section>

      <Ticker items={notes.length ? notes : tickerItems} className={tickerClass} itemClassName={tickerItemClass} duration={45} reverse />
      <HowToOrder number={2} />
      <Ticker items={tickerItems} className={tickerClass} itemClassName={tickerItemClass} duration={35} />
      <DesignerVsClone number={3} />
      <Ticker items={occasionTicker} className={tickerClass} itemClassName={tickerItemClass} duration={30} reverse />
      <HowDecantsWork number={4} />
      <Ticker items={tickerItems} className={tickerClass} itemClassName={tickerItemClass} duration={35} />
      <TelegramChannel number={5} />
      <FaqPreview number={6} settings={settings} />
    </>
  );
}
