import { Suspense } from "react";
import { getBanners, getProducts } from "@/data";
import { phnomPenhDate } from "@/lib/format";
import { Hero } from "@/components/client/Banners";
import { Catalog, CatalogStatic } from "@/components/client/Catalog";
import type { CardProduct } from "@/components/ProductCard";

export const revalidate = 300;

export default async function HomePage() {
  const [products, banners] = await Promise.all([getProducts(), getBanners()]);
  const heroes = banners.filter((b) => b.type === "hero");
  // The grid only needs card + search fields; descriptions stay on the product page.
  const cards: CardProduct[] = products.map(({ description: _description, ...rest }) => rest);

  return (
    <>
      <Hero banners={heroes} serverToday={phnomPenhDate()} />
      {/* The pre-rendered HTML shows the full grid; filters from the URL apply after load. */}
      <Suspense fallback={<CatalogStatic products={cards} />}>
        <Catalog products={cards} />
      </Suspense>
    </>
  );
}
