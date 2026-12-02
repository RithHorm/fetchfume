import Link from "next/link";
import { fromPrice, isAllSoldOut } from "@/lib/product";
import type { Product } from "@/lib/types";
import { Badges } from "./Badges";
import { Price } from "./Price";
import { ProductImage } from "./ProductImage";
import { T } from "./T";

export type CardProduct = Omit<Product, "description">;

export function ProductCard({ product, priority = false }: { product: CardProduct; priority?: boolean }) {
  const soldOut = isAllSoldOut(product);
  const { price, regular } = fromPrice(product);
  return (
    <Link
      href={`/product/${product.id}`}
      className={`group block focus-visible:outline-2 focus-visible:outline-offset-4 ${soldOut ? "text-neutral-400" : ""}`}
    >
      <div className="relative aspect-[4/5] overflow-hidden bg-neutral-100">
        <div className="absolute inset-0 transition-transform duration-500 ease-out group-hover:scale-[1.03]">
          <ProductImage
            photo={product.photo}
            alt={product.name}
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
            priority={priority}
            muted={soldOut}
            showLabel={false}
          />
        </div>
        <Badges product={product} className="absolute left-2 top-2" />
      </div>
      <div className="pt-3">
        {product.brand ? (
          <p className="caps truncate text-[10px] font-bold text-neutral-500">{product.brand}</p>
        ) : null}
        <h3 className="mt-1 line-clamp-2 text-sm font-bold leading-snug">{product.name}</h3>
        {product.type === "clone" && product.inspiredBy ? (
          <p className="mt-0.5 line-clamp-1 text-xs text-neutral-500">
            <T k="inspiredBy" vars={{ name: product.inspiredBy }} />
          </p>
        ) : null}
        <p className="mt-2 text-sm">
          <span className="mr-1 text-xs text-neutral-500"><T k="from" /></span>
          <Price price={price} regular={regular} />
        </p>
      </div>
    </Link>
  );
}
