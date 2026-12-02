import type { Metadata } from "next";
import { getProducts } from "@/data";
import { Finder } from "@/components/client/Finder";
import type { CardProduct } from "@/components/ProductCard";
import { SectionHeader } from "@/components/SectionHeader";
import { T } from "@/components/T";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Scent Finder",
  description: "Three taps: occasion, vibe and budget. Get three perfume suggestions from FetchFume.",
  alternates: { canonical: "/finder" },
};

export default async function FinderPage() {
  const products = await getProducts();
  const cards: CardProduct[] = products.map(({ description: _d, ...rest }) => rest);
  return (
    <>
      <SectionHeader as="h1" title={{ en: "Scent Finder", km: "ស្វែងរកក្លិន" }} id="finder-title" />
      <div className="mx-auto max-w-4xl px-4 pb-20 pt-6 sm:px-6">
        <p className="mb-8 text-lg font-semibold"><T k="finderIntro" /></p>
        <Finder products={cards} />
      </div>
    </>
  );
}
