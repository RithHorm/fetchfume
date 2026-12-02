import Link from "next/link";
import { isAllSoldOut } from "@/lib/product";
import type { Product } from "@/lib/types";
import { Badges } from "./Badges";
import { PriceTable } from "./PriceTable";
import { ProductImage } from "./ProductImage";
import { T } from "./T";

export type CardProduct = Omit<Product, "description">;

/**
 * Shop card: photo, brand, name, "Inspired by" for clones, badges and the price of EVERY size.
 * A fully sold-out card is greyed but still visible and clickable.
 */
export function ProductCard({ product, priority = false }: { product: CardProduct; priority?: boolean }) {
  const soldOut = isAllSoldOut(product);
  return (
    <Link
      href={`/product/${product.id}`}
      className={`group flex h-full flex-col bg-white focus-visible:outline-offset-[-6px] ${soldOut ? "text-[var(--muted)]" : ""}`}
    >
      <div className="relative aspect-[4/5] overflow-hidden border-b-2 border-black bg-white">
        <div className="absolute inset-0 transition-transform duration-500 ease-out group-hover:scale-[1.04]">
          <ProductImage
            photo={product.photo}
            alt={product.name}
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
            priority={priority}
            muted={soldOut}
            showLabel={false}
          />
        </div>
        <Badges product={product} className="absolute left-0 top-0" />
      </div>
      <div className="flex flex-1 flex-col p-3 sm:p-4">
        {product.brand ? (
          <p className="mono truncate text-[10px] font-bold uppercase">{product.brand}</p>
        ) : null}
        <h3 className="heavy mt-1 line-clamp-2 text-[17px] uppercase leading-[0.95] sm:text-xl">{product.name}</h3>
        {product.type === "clone" && product.inspiredBy ? (
          <p className="mt-1 line-clamp-2 text-[11px] leading-snug">
            <T k="inspiredBy" vars={{ name: product.inspiredBy }} />
          </p>
        ) : null}
        <div className="mt-auto pt-3">
          <PriceTable product={product} />
        </div>
      </div>
    </Link>
  );
}
